"""
Layer 2 — Candidate API Routes
"""
import uuid
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from backend.db.database import get_db, SessionLocal        # ← SessionLocal for background tasks
from backend.db.models import HiringRequest, RequestStatus, Interview, InterviewCandidate, ExamSession, ExamStatus
from backend.schema.candidate import (
    CandidateApplicationCreate,
    CandidateApplicationResponse,
    CandidateScoreResponse,
    ShortlistResponse,
)
from backend.service.candidate_service import (
    create_candidate_profile,
    get_candidate_profile,
    get_candidates_for_job,
    update_candidate_status,
    save_parsed_resume,
    save_candidate_score,
    get_candidate_score,
    get_shortlisted_candidates,
    extract_resume_text,
    infer_domain_type,
    infer_seniority,
)
from agent.graph.candidate_pipeline import run_candidate_pipeline
from backend.utils.redis_client import cache_get, cache_set, cache_delete_pattern
import json

router = APIRouter(prefix="/candidates", tags=["Layer 2 — Candidate Intelligence"])


# ─────────────────────────────────────────────
# POST /candidates/apply
# ─────────────────────────────────────────────

@router.post("/apply", response_model=CandidateApplicationResponse, status_code=201)
async def apply_for_job(
    payload: CandidateApplicationCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    try:
        job_id_str = str(payload.job_id).strip()
        job_uuid = uuid.UUID(job_id_str)
    except (ValueError, AttributeError):
        raise HTTPException(status_code=400, detail=f"Invalid job_id format: '{payload.job_id}'")

    job = db.query(HiringRequest).filter(HiringRequest.id == job_uuid).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")
    if job.status != RequestStatus.active:
        raise HTTPException(status_code=400, detail="This job is not currently accepting applications")

    profile = create_candidate_profile(db, payload, job_uuid)

    # Pass only IDs to background task — it opens its own session
    background_tasks.add_task(
        _run_candidate_scoring_pipeline,
        candidate_id = profile.id,
        job_id       = job.id,
        payload      = payload,
    )

    return CandidateApplicationResponse(
        status       = "success",
        candidate_id = str(profile.id),
        message      = "Application received. AI is analyzing your profile.",
    )


# ─────────────────────────────────────────────
# GET /candidates/interviews/list  (MUST be before /{candidate_id})
# ─────────────────────────────────────────────

@router.get("/interviews/list")
def list_interviews(db: Session = Depends(get_db)):
    cache_key = "cache:interviews:list"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    from backend.db.models import CandidateProfile, CandidateScore
    interviews = db.query(Interview).all()
    results = []
    for iv in interviews:
        job = db.query(HiringRequest).filter(HiringRequest.id == iv.job_id).first()
        candidates_in = db.query(InterviewCandidate).filter(InterviewCandidate.interview_id == iv.id).all()
        candidate_list = []
        for ic in candidates_in:
            profile = db.query(CandidateProfile).filter(CandidateProfile.id == ic.candidate_id).first()
            score = db.query(CandidateScore).filter(CandidateScore.candidate_id == ic.candidate_id).first()
            exam_session = db.query(ExamSession).filter(
                ExamSession.candidate_id == ic.candidate_id,
                ExamSession.job_id == iv.job_id,
                ExamSession.status != ExamStatus.completed,
            ).first()
            # Auto-create exam session if missing or all are completed
            if not exam_session:
                exam_session = ExamSession(candidate_id=ic.candidate_id, job_id=iv.job_id)
                db.add(exam_session)
                db.commit()
                db.refresh(exam_session)
            candidate_list.append({
                "candidate_id": str(ic.candidate_id),
                "name": profile.name if profile else "Unknown",
                "email": profile.email if profile else "",
                "status": ic.status.value,
                "email_sent": ic.email_sent,
                "webhook_status": ic.webhook_status,
                "final_score": score.final_score if score else None,
                "invited_at": ic.invited_at.isoformat() if ic.invited_at else None,
                "session_id": str(exam_session.id) if exam_session else None,
            })
        results.append({
            "interview_id": str(iv.id),
            "job_id": str(iv.job_id),
            "role_title": job.role_title if job else "Unknown",
            "company_name": job.company_name if job else "",
            "status": iv.status.value,
            "candidates": candidate_list,
            "total_candidates": len(candidate_list),
            "created_at": iv.created_at.isoformat() if iv.created_at else None,
        })
    response = {"interviews": results, "total": len(results)}
    cache_set(cache_key, json.dumps(response), ttl_seconds=120)
    return response


# ─────────────────────────────────────────────
# GET /candidates/{candidate_id}
# ─────────────────────────────────────────────

@router.get("/{candidate_id}", response_model=CandidateScoreResponse)
def get_candidate_status(candidate_id: str, db: Session = Depends(get_db)):
    try:
        cand_uuid = uuid.UUID(candidate_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid candidate_id format")

    cache_key = f"cache:candidates:{candidate_id}"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    profile = get_candidate_profile(db, cand_uuid)
    if not profile:
        raise HTTPException(status_code=404, detail="Candidate not found")

    score = get_candidate_score(db, cand_uuid)

    response = CandidateScoreResponse(
        candidate_id           = str(profile.id),
        job_id                 = str(profile.job_id),
        name                   = profile.name,
        email                  = profile.email,
        final_score            = score.final_score if score else None,
        skill_match_score      = score.skill_match_score if score else None,
        experience_depth_score = score.experience_depth_score if score else None,
        project_quality_score  = score.project_quality_score if score else None,
        github_activity_score  = score.github_activity_score if score else None,
        domain_alignment_score = score.domain_alignment_score if score else None,
        communication_score    = score.communication_score if score else None,
        decision               = score.decision.value if score and score.decision else None,
        strengths              = score.strengths if score else None,
        weaknesses             = score.weaknesses if score else None,
        skills_matched         = score.skills_matched if score else None,
        skills_missing         = score.skills_missing if score else None,
        red_flags              = score.red_flags if score else None,
        ai_reasoning           = score.ai_reasoning if score else None,
        confidence             = score.confidence if score else None,
    )
    cache_set(cache_key, json.dumps(response.model_dump()), ttl_seconds=180)
    return response


# ─────────────────────────────────────────────
# GET /candidates/{candidate_id}/interview
# ─────────────────────────────────────────────

@router.get("/{candidate_id}/interview")
def get_candidate_interview(candidate_id: str, db: Session = Depends(get_db)):
    try:
        cand_uuid = uuid.UUID(candidate_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid candidate_id format")

    cache_key = f"cache:candidates:interview:{candidate_id}"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    ic = db.query(InterviewCandidate).filter(InterviewCandidate.candidate_id == cand_uuid).first()
    if not ic:
        return {"has_interview": False, "interview": None}

    response = {
        "has_interview": True,
        "interview": {
            "id": str(ic.interview_id),
            "status": ic.status.value,
            "email_sent": ic.email_sent,
            "webhook_status": ic.webhook_status,
            "invited_at": ic.invited_at.isoformat() if ic.invited_at else None,
            "completed_at": ic.completed_at.isoformat() if ic.completed_at else None,
        },
    }
    cache_set(cache_key, json.dumps(response), ttl_seconds=120)
    return response


# ─────────────────────────────────────────────
# PATCH /candidates/{candidate_id}/interview/complete
# ─────────────────────────────────────────────

@router.patch("/{candidate_id}/interview/complete")
def mark_interview_completed(candidate_id: str, db: Session = Depends(get_db)):
    try:
        cand_uuid = uuid.UUID(candidate_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid candidate_id format")

    ic = db.query(InterviewCandidate).filter(InterviewCandidate.candidate_id == cand_uuid).first()
    if not ic:
        raise HTTPException(status_code=404, detail="No interview found for this candidate")

    from sqlalchemy import func as sa_func
    from backend.db.models import InterviewCandidateStatus
    ic.status = InterviewCandidateStatus.completed
    ic.completed_at = sa_func.now()
    db.commit()

    cache_delete_pattern("cache:interviews:*")
    cache_delete_pattern("cache:candidates:*")
    return {"status": "completed", "message": "Interview marked as completed"}


# ─────────────────────────────────────────────
# GET /candidates/job/{job_id}/shortlist
# ─────────────────────────────────────────────

@router.get("/job/{job_id}/shortlist", response_model=ShortlistResponse)
def get_shortlist(job_id: str, db: Session = Depends(get_db)):
    try:
        job_uuid = uuid.UUID(job_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid job_id format")

    cache_key = f"cache:candidates:shortlist:{job_id}"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    all_candidates = get_candidates_for_job(db, job_uuid)
    shortlisted    = get_shortlisted_candidates(db, job_uuid)

    # Build a set of scored candidate IDs for quick lookup
    scored_ids = {score.candidate_id for score in shortlisted}

    candidates_out = []
    # First add scored/shortlisted candidates
    for score in shortlisted:
        profile = get_candidate_profile(db, score.candidate_id)
        if not profile:
            continue
        candidates_out.append(CandidateScoreResponse(
            candidate_id           = str(profile.id),
            job_id                 = str(profile.job_id),
            name                   = profile.name,
            email                  = profile.email,
            final_score            = score.final_score,
            skill_match_score      = score.skill_match_score,
            experience_depth_score = score.experience_depth_score,
            project_quality_score  = score.project_quality_score,
            github_activity_score  = score.github_activity_score,
            domain_alignment_score = score.domain_alignment_score,
            communication_score    = score.communication_score,
            decision               = score.decision.value if score.decision else None,
            strengths              = score.strengths or [],
            weaknesses             = score.weaknesses or [],
            skills_matched         = score.skills_matched or [],
            skills_missing         = score.skills_missing or [],
            red_flags              = score.red_flags or [],
            ai_reasoning           = score.ai_reasoning,
            confidence             = score.confidence,
        ))

    # Then add unscored candidates (processing/received) so they appear in the tab
    for profile in all_candidates:
        if profile.id in scored_ids:
            continue
        candidates_out.append(CandidateScoreResponse(
            candidate_id           = str(profile.id),
            job_id                 = str(profile.job_id),
            name                   = profile.name,
            email                  = profile.email,
            final_score            = None,
            skill_match_score      = None,
            experience_depth_score = None,
            project_quality_score  = None,
            github_activity_score  = None,
            domain_alignment_score = None,
            communication_score    = None,
            decision               = profile.status.value if profile.status else "processing",
            strengths              = None,
            weaknesses             = None,
            skills_matched         = None,
            skills_missing         = None,
            red_flags              = None,
            ai_reasoning           = None,
            confidence             = None,
        ))

    response = ShortlistResponse(
        job_id           = job_id,
        total_candidates = len(all_candidates),
        shortlisted      = len(candidates_out),
        candidates       = candidates_out,
    )
    cache_set(cache_key, json.dumps(response.model_dump()), ttl_seconds=120)
    return response


# ─────────────────────────────────────────────
# BACKGROUND TASK — owns its own DB session
# ─────────────────────────────────────────────

async def _run_candidate_scoring_pipeline(
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
    payload: CandidateApplicationCreate,
):
    """
    Opens its own DB session — never reuses the request session.
    """
    db = SessionLocal()
    try:
        from backend.service.activity_service import log_activity

        # Re-fetch job from fresh session
        job = db.query(HiringRequest).filter(HiringRequest.id == job_id).first()
        if not job:
            return

        update_candidate_status(db, candidate_id, "processing")
        log_activity("scoring", "candidate_received", f"New application from {payload.name} for {job.role_title}", {"candidate_id": str(candidate_id), "job_id": str(job_id), "name": payload.name})

        resume_text = ""
        if payload.resume_base64:
            fmt = payload.resume_format.value if payload.resume_format else "pdf"
            resume_text = extract_resume_text(payload.resume_base64, fmt)

        domain_type    = infer_domain_type(job.role_title, job.required_skills or [])
        role_seniority = infer_seniority(job.experience_min, job.experience_max, job.role_title)

        log_activity("scoring", "ai_scoring_started", f"AI scoring started for {payload.name} (domain: {domain_type})", {"candidate_id": str(candidate_id), "domain_type": domain_type})

        pipeline_input = {
            "candidate_id":    str(candidate_id),
            "job_id":          str(job.id),
            "name":            payload.name,
            "email":           payload.email,
            "resume_text":     resume_text,
            "github_url":      payload.github_url,
            "portfolio_url":   payload.portfolio_url,
            "role_title":      job.role_title,
            "required_skills": job.required_skills or [],
            "preferred_skills": job.preferred_skills or [],
            "experience_min":  job.experience_min,
            "experience_max":  job.experience_max,
            "domain_type":     domain_type,
        }

        result = await run_candidate_pipeline(pipeline_input)

        if result.get("scoring_error"):
            update_candidate_status(db, candidate_id, "received")
            log_activity("scoring", "scoring_failed", f"Scoring failed for {payload.name}: {result.get('scoring_error')}", {"candidate_id": str(candidate_id)})
            return

        parsed_resume      = result.get("parsed_resume", {})
        candidate_scores   = result.get("candidate_scores", {})
        candidate_analysis = result.get("candidate_analysis", {})

        if parsed_resume:
            save_parsed_resume(db, candidate_id, resume_text, parsed_resume)

        if candidate_scores:
            save_candidate_score(
                db           = db,
                candidate_id = candidate_id,
                job_id       = job.id,
                scores       = candidate_scores,
                analysis     = candidate_analysis or {},
            )

            final_score = candidate_scores.get("final_score", 0)
            decision    = candidate_scores.get("decision", "reject")
            new_status  = "shortlisted" if decision in ("shortlist", "review") else "rejected"
            update_candidate_status(db, candidate_id, new_status)

            log_activity("scoring", "scoring_completed", f"{payload.name} scored {final_score}% → {decision}", {"candidate_id": str(candidate_id), "final_score": final_score, "decision": decision})

            from backend.routes.sse import broadcast_invalidation
            broadcast_invalidation(["candidates", "interviews", "activity"], f"{payload.name} scored {final_score}%")
            cache_delete_pattern("cache:candidates:*")
            cache_delete_pattern("cache:interviews:*")
            cache_delete_pattern("cache:reviews:*")

            # Auto-invite to interview + send email when score > 50%
            if final_score > 50:
                interview = db.query(Interview).filter(Interview.job_id == job.id).first()
                if interview:
                    # Create exam session for this candidate
                    from backend.service.exam_service import create_exam_session
                    exam_session = create_exam_session(db, candidate_id, job.id)

                    from backend.service.distribution_service import trigger_interview_invitation
                    result = await trigger_interview_invitation(
                        candidate_id    = candidate_id,
                        job_id          = job.id,
                        candidate_name  = payload.name,
                        candidate_email = payload.email,
                        role_title      = job.role_title,
                        company_name    = job.company_name,
                    )
                    webhook_status = 200 if result.get("status") == "sent" else None
                    ic = InterviewCandidate(
                        interview_id   = interview.id,
                        candidate_id   = candidate_id,
                        email_sent     = webhook_status == 200,
                        webhook_status = webhook_status,
                    )
                    db.add(ic)
                    db.commit()

                    log_activity("email", "interview_email_sent", f"Interview invitation sent to {payload.name} ({payload.email}) — webhook {webhook_status or 'failed'}", {"candidate_id": str(candidate_id), "webhook_status": webhook_status, "email": payload.email})
    finally:
        db.close()
