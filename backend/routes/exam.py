"""
Layer 3 — Exam API Routes
"""
import uuid
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from backend.db.database import get_db, SessionLocal         # ← SessionLocal for background tasks
from backend.db.models import HiringRequest, CandidateProfile, ExamStatus
from backend.schema.exam import (
    StartExamRequest,
    StartExamResponse,
    LevelQuestionsResponse,
    QuestionItem,
    LevelSubmission,
    LevelResult,
    ExamEvaluationResponse,
)
from backend.service.exam_service import (
    create_exam_session,
    get_exam_session,
    get_session_for_candidate,
    start_session,
    complete_session,
    generate_level_questions,
    save_exam_responses,
    update_evaluated_responses,
    score_level,
    generate_final_evaluation,
    get_candidate_evaluation,
    LEVELS,
)
from backend.service.candidate_service import infer_domain_type, infer_seniority
from backend.service.decision_service import create_decision_record
from agent.graph.exam_pipeline import run_exam_setup
from backend.utils.redis_client import cache_get, cache_set
import json

router = APIRouter(prefix="/exam", tags=["Layer 3 — Examination Engine"])


# ─────────────────────────────────────────────
# POST /exam/start
# ─────────────────────────────────────────────

@router.post("/start", response_model=StartExamResponse, status_code=201)
async def start_exam(payload: StartExamRequest, db: Session = Depends(get_db)):
    try:
        candidate_uuid = uuid.UUID(payload.candidate_id)
        job_uuid       = uuid.UUID(payload.job_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid candidate_id or job_id format")

    candidate = db.query(CandidateProfile).filter(CandidateProfile.id == candidate_uuid).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    job = db.query(HiringRequest).filter(HiringRequest.id == job_uuid).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    existing = get_session_for_candidate(db, candidate_uuid, job_uuid)
    if existing and existing.status == ExamStatus.in_progress:
        raise HTTPException(status_code=409, detail="Exam already in progress for this candidate")

    # Pull pre-generated blueprint/questions from Interview record
    from backend.db.models import Interview
    interview = db.query(Interview).filter(Interview.job_id == job_uuid).first()

    if interview and interview.blueprint and interview.questions:
        blueprint = interview.blueprint
        all_questions = interview.questions
    else:
        # Fallback: generate on the fly if not pre-generated
        domain_type    = infer_domain_type(job.role_title, job.required_skills or [])
        role_seniority = infer_seniority(job.experience_min, job.experience_max, job.role_title)

        setup_result = await run_exam_setup({
            "candidate_id":    payload.candidate_id,
            "job_id":          payload.job_id,
            "role_title":      job.role_title,
            "domain_type":     domain_type,
            "role_seniority":  role_seniority,
            "required_skills": job.required_skills or [],
            "experience_min":  job.experience_min,
            "experience_max":  job.experience_max,
            "current_level":   "L1",
        })
        blueprint = setup_result.get("exam_blueprint", {})
        all_questions = {"L1": setup_result.get("generated_questions", [])}

    if not blueprint:
        raise HTTPException(status_code=500, detail="Failed to generate exam blueprint")

    session = create_exam_session(db, candidate_uuid, job_uuid)

    # Store blueprint with all cached questions on the session
    cached_questions = {k: v for k, v in all_questions.items()}
    start_session(db, session, {**blueprint, "_cached_questions": cached_questions})

    return StartExamResponse(
        status       = "started",
        session_id   = str(session.id),
        candidate_id = payload.candidate_id,
        job_id       = payload.job_id,
        blueprint    = blueprint,
        first_level  = 1,
        message      = f"Exam started. You have {len(LEVELS)} levels. Complete L1 to proceed.",
    )


# ─────────────────────────────────────────────
# POST /exam/{session_id}/begin — start an existing session
# ─────────────────────────────────────────────

@router.post("/{session_id}/begin")
async def begin_exam(session_id: str, db: Session = Depends(get_db)):
    """Start an existing exam session (created when candidate was invited)."""
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid session_id format")

    session = get_exam_session(db, session_uuid)
    if not session:
        raise HTTPException(status_code=404, detail="Exam session not found")

    if session.status == ExamStatus.in_progress:
        return {"status": "already_started", "session_id": session_id}

    if session.status == ExamStatus.completed:
        raise HTTPException(status_code=400, detail="Exam already completed")

    # Get pre-generated blueprint/questions from Interview
    from backend.db.models import Interview
    job = db.query(HiringRequest).filter(HiringRequest.id == session.job_id).first()
    interview = db.query(Interview).filter(Interview.job_id == session.job_id).first()

    if interview and interview.blueprint and interview.questions:
        blueprint = interview.blueprint
        cached_questions = interview.questions
    else:
        # Fallback: generate on the fly
        domain_type = infer_domain_type(job.role_title, job.required_skills or []) if job else "software_engineering"
        role_seniority = infer_seniority(job.experience_min, job.experience_max, job.role_title) if job else "mid"
        setup_result = await run_exam_setup({
            "job_id": str(session.job_id),
            "role_title": job.role_title if job else "",
            "domain_type": domain_type,
            "role_seniority": role_seniority,
            "required_skills": job.required_skills or [] if job else [],
            "experience_min": job.experience_min if job else 0,
            "experience_max": job.experience_max if job else 5,
            "current_level": "L1",
        })
        blueprint = setup_result.get("exam_blueprint", {})
        cached_questions = {"L1": setup_result.get("generated_questions", [])}

    start_session(db, session, {**blueprint, "_cached_questions": cached_questions})
    return {"status": "started", "session_id": session_id, "blueprint": blueprint}


# ─────────────────────────────────────────────
# GET /exam/{session_id}/level/{level}
# ─────────────────────────────────────────────

@router.get("/{session_id}/level/{level}", response_model=LevelQuestionsResponse)
async def get_level_questions(session_id: str, level: int, db: Session = Depends(get_db)):
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid session_id format")

    session = get_exam_session(db, session_uuid)
    if not session:
        raise HTTPException(status_code=404, detail="Exam session not found")
    if session.status != ExamStatus.in_progress:
        raise HTTPException(status_code=400, detail=f"Exam is not active (status: {session.status.value})")

    level_key    = f"L{level}"
    blueprint    = session.blueprint or {}
    level_config = blueprint.get("levels", {}).get(level_key, {})

    if not level_config:
        raise HTTPException(status_code=400, detail=f"Level {level} is not part of this exam")

    cached = blueprint.get("_cached_questions", {}).get(level_key)

    if not cached:
        job = db.query(HiringRequest).filter(HiringRequest.id == session.job_id).first()
        domain_type = infer_domain_type(job.role_title, job.required_skills or []) if job else "software_engineering"

        questions = await generate_level_questions(
            session         = session,
            level           = level_key,
            role_title      = job.role_title if job else "",
            domain_type     = domain_type,
            required_skills = job.required_skills or [] if job else [],
        )

        blueprint.setdefault("_cached_questions", {})[level_key] = questions
        session.blueprint = blueprint
        db.commit()
    else:
        questions = cached

    return LevelQuestionsResponse(
        session_id         = session_id,
        level              = level,
        level_type         = level_config.get("type", ""),
        questions          = [
            QuestionItem(
                question_id        = q.get("question_id", ""),
                level              = level,
                question_type      = q.get("question_type", "mcq"),
                question_text      = q.get("question_text", ""),
                options            = q.get("options"),
                time_limit_minutes = level_config.get("time_limit_minutes", 20),
            )
            for q in questions
        ],
        cutoff_score       = level_config.get("cutoff_score", 60),
        time_limit_minutes = level_config.get("time_limit_minutes", 20),
    )


# ─────────────────────────────────────────────
# POST /exam/{session_id}/submit
# ─────────────────────────────────────────────

@router.post("/{session_id}/submit", response_model=LevelResult)
async def submit_level_answers(
    session_id: str,
    payload: LevelSubmission,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid session_id format")

    session = get_exam_session(db, session_uuid)
    if not session:
        raise HTTPException(status_code=404, detail="Exam session not found")
    if session.status != ExamStatus.in_progress:
        raise HTTPException(status_code=400, detail="Exam session is not active")

    level_key  = f"L{payload.level}"
    blueprint  = session.blueprint or {}
    questions  = blueprint.get("_cached_questions", {}).get(level_key, [])

    if not questions:
        raise HTTPException(status_code=400, detail=f"No questions found for L{payload.level}. Call GET /level/{payload.level} first.")

    answers = [{"question_id": a.question_id, "response": a.response} for a in payload.answers]

    save_exam_responses(db, session_uuid, payload.level, questions, answers)
    scoring_result = await score_level(questions, answers, blueprint, level_key)
    update_evaluated_responses(db, session_uuid, payload.level, scoring_result.get("evaluated", []))

    passed      = scoring_result["passed"]
    score       = scoring_result["score"]
    cutoff      = scoring_result["cutoff"]
    next_level  = payload.level + 1
    can_proceed = passed and next_level <= 5

    if not passed or payload.level == 5:
        level_results = _get_all_level_results(db, session_uuid, blueprint, scoring_result, payload.level)
        complete_session(db, session)

        # Finalize in background — own session
        background_tasks.add_task(
            _finalize_exam,
            candidate_id  = session.candidate_id,
            job_id        = session.job_id,
            session_id    = session.id,
            level_results = level_results,
        )

    msg = (
        f"Level {payload.level} passed! Score: {score:.1f}%."
        if passed else
        f"Level {payload.level} not passed. Score: {score:.1f}% (required: {cutoff}%). Exam ended."
    )
    if can_proceed:
        msg += f" Proceed to Level {next_level}."

    return LevelResult(
        session_id  = session_id,
        level       = payload.level,
        score       = score,
        cutoff      = cutoff,
        passed      = passed,
        can_proceed = can_proceed,
        message     = msg,
    )


# ─────────────────────────────────────────────
# GET /exam/{session_id}/result
# ─────────────────────────────────────────────

@router.get("/{session_id}/result", response_model=ExamEvaluationResponse)
def get_exam_result(session_id: str, db: Session = Depends(get_db)):
    try:
        session_uuid = uuid.UUID(session_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid session_id format")

    cache_key = f"cache:exam:result:{session_id}"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    session = get_exam_session(db, session_uuid)
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    evaluation = get_candidate_evaluation(db, session.candidate_id, session.job_id)
    if not evaluation:
        raise HTTPException(status_code=404, detail="Evaluation not yet available. Exam may still be processing.")

    response = ExamEvaluationResponse(
        candidate_id          = str(evaluation.candidate_id),
        job_id                = str(evaluation.job_id),
        session_id            = session_id,
        exam_completed        = True,
        highest_level_reached = evaluation.highest_level_reached or 0,
        final_exam_score      = evaluation.final_exam_score or 0,
        level_results         = evaluation.level_results or {},
        scores_breakdown      = evaluation.scores_breakdown or {},
        skill_performance_map = evaluation.skill_performance_map or {},
        hire_recommendation   = evaluation.hire_recommendation.value if evaluation.hire_recommendation else "hold",
        ai_evaluation_summary = evaluation.ai_evaluation_summary or "",
        strengths             = evaluation.strengths or [],
        weaknesses            = evaluation.weaknesses or [],
        confidence            = evaluation.confidence or 0.0,
    )
    cache_set(cache_key, json.dumps(response.model_dump()), ttl_seconds=300)
    return response


# ─────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────

def _get_all_level_results(db, session_uuid, blueprint, last_level_result, last_level_num) -> dict:
    from backend.db.models import ExamResponse

    level_results = {}
    for lvl_num in range(1, last_level_num + 1):
        level_key    = f"L{lvl_num}"
        level_config = blueprint.get("levels", {}).get(level_key, {})
        cutoff       = level_config.get("cutoff_score", 60)

        if lvl_num == last_level_num:
            level_results[level_key] = {
                "score":  last_level_result["score"],
                "passed": last_level_result["passed"],
                "cutoff": cutoff,
            }
        else:
            responses = db.query(ExamResponse).filter(
                ExamResponse.session_id == session_uuid,
                ExamResponse.level == lvl_num,
            ).all()
            if responses:
                total_awarded = sum(r.score_awarded or 0 for r in responses)
                total_max     = sum(r.max_score or 10 for r in responses)
                pct = (total_awarded / total_max * 100) if total_max > 0 else 0
                level_results[level_key] = {
                    "score":  round(pct, 2),
                    "passed": pct >= cutoff,
                    "cutoff": cutoff,
                }

    for lvl_num in range(last_level_num + 1, 6):
        level_results[f"L{lvl_num}"] = {"score": None, "passed": None, "note": "Not reached"}

    return level_results


async def _finalize_exam(
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
    session_id: uuid.UUID,
    level_results: dict,
):
    """Background task — owns its own DB session."""
    db = SessionLocal()
    try:
        job       = db.query(HiringRequest).filter(HiringRequest.id == job_id).first()
        candidate = db.query(CandidateProfile).filter(CandidateProfile.id == candidate_id).first()

        if not job or not candidate:
            return

        from backend.service.exam_service import get_exam_session as _get_session
        session = _get_session(db, session_id)
        if not session:
            return

        evaluation = await generate_final_evaluation(
            db             = db,
            session        = session,
            candidate_id   = candidate_id,
            job_id         = job_id,
            candidate_name = candidate.name,
            role_title     = job.role_title,
            level_results  = level_results,
        )

        if evaluation:
            from backend.service.decision_service import get_decision_record
            from backend.service.candidate_service import get_candidate_score

            decision = get_decision_record(db, candidate_id, job_id)
            if decision:
                decision.ai_recommendation   = evaluation.hire_recommendation
                decision.combined_confidence = evaluation.confidence
                score = get_candidate_score(db, candidate_id)
                if score and score.final_score and evaluation.final_exam_score:
                    combined = (score.final_score * 0.4) + (evaluation.final_exam_score * 0.6)
                    decision.combined_score = round(combined, 2)
                db.commit()
            else:
                create_decision_record(
                    db                  = db,
                    candidate_id        = candidate_id,
                    job_id              = job_id,
                    ai_recommendation   = evaluation.hire_recommendation.value if evaluation.hire_recommendation else None,
                    combined_score      = evaluation.final_exam_score,
                    combined_confidence = evaluation.confidence,
                )
    finally:
        db.close()
