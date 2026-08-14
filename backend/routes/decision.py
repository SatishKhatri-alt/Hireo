"""
Layer 4 — Human-in-the-Loop Decision Routes
"""
import uuid
from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.db.database import get_db
from backend.db.models import HiringRequest, ReviewStatus
from backend.schema.decision import (
    HumanReviewRequest,
    HumanReviewResponse,
    CandidateDossier,
    JobReviewQueueResponse,
)
from backend.service.decision_service import (
    build_candidate_dossier,
    get_job_review_queue,
    process_review_action,
    mark_under_review,
    get_audit_trail,
    get_pending_reviews_for_job,
)
from backend.utils.redis_client import cache_get, cache_set, cache_delete_pattern
import json

router = APIRouter(prefix="/decisions", tags=["Layer 4 — Human Decision"])


@router.get("/job/{job_id}/queue", response_model=JobReviewQueueResponse)
def get_review_queue(job_id: str, db: Session = Depends(get_db)):
    """Get all candidate dossiers for a job, ordered by recommendation priority."""
    try:
        job_uuid = uuid.UUID(job_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid job_id format")

    cache_key = f"cache:reviews:queue:{job_id}"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    job = db.query(HiringRequest).filter(HiringRequest.id == job_uuid).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    candidates = get_job_review_queue(db, job_uuid)
    pending = get_pending_reviews_for_job(db, job_uuid)

    approved = sum(1 for c in candidates if c.get("review_status") == "approved")
    rejected = sum(1 for c in candidates if c.get("review_status") == "rejected")

    response = JobReviewQueueResponse(
        job_id=job_id,
        role_title=job.role_title,
        total_candidates=len(candidates),
        pending_review=len(pending),
        approved=approved,
        rejected=rejected,
        candidates=[CandidateDossier(**c) for c in candidates],
    )
    cache_set(cache_key, json.dumps(response.model_dump()), ttl_seconds=120)
    return response


@router.get("/candidate/{candidate_id}/dossier", response_model=CandidateDossier)
def get_dossier(candidate_id: str, job_id: str = Query(...), db: Session = Depends(get_db)):
    """Get aggregated candidate dossier (Layer 2 + Layer 3 combined)."""
    try:
        cand_uuid = uuid.UUID(candidate_id)
        job_uuid = uuid.UUID(job_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid ID format")

    cache_key = f"cache:reviews:dossier:{candidate_id}:{job_id}"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    dossier = build_candidate_dossier(db, cand_uuid, job_uuid)
    if not dossier or dossier.get("name") == "Unknown":
        raise HTTPException(status_code=404, detail="Candidate not found")

    response = CandidateDossier(**dossier)
    cache_set(cache_key, json.dumps(response.model_dump()), ttl_seconds=180)
    return response


@router.post("/review", response_model=HumanReviewResponse)
async def submit_review(payload: HumanReviewRequest, db: Session = Depends(get_db)):
    """Process a human review action: approve, reject, override, or escalate."""
    # Validate override justification
    if payload.action == "override":
        if not payload.override_type:
            raise HTTPException(status_code=400, detail="override_type required for override action")
        if not payload.override_justification or len(payload.override_justification) < 20:
            raise HTTPException(status_code=400, detail="override_justification must be at least 20 characters")

    try:
        cand_uuid = uuid.UUID(payload.candidate_id)
        job_uuid = uuid.UUID(payload.job_id)
        reviewer_uuid = uuid.UUID(payload.reviewer_user_id) if payload.reviewer_user_id else None
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid ID format")

    decision = process_review_action(
        db=db,
        candidate_id=cand_uuid,
        job_id=job_uuid,
        action=payload.action.value,
        reviewer_role=payload.reviewer_role,
        reviewer_user_id=reviewer_uuid,
        notes=payload.notes,
        override_type=payload.override_type.value if payload.override_type else None,
        override_justification=payload.override_justification,
    )

    # Send selection email when candidate is approved
    if decision.final_human_decision == "approved":
        from backend.db.models import CandidateProfile
        from backend.service.distribution_service import trigger_selection_notification
        from backend.service.activity_service import log_activity
        profile = db.query(CandidateProfile).filter(CandidateProfile.id == cand_uuid).first()
        job = db.query(HiringRequest).filter(HiringRequest.id == job_uuid).first()
        if profile and job:
            await trigger_selection_notification(
                candidate_id=cand_uuid,
                job_id=job_uuid,
                candidate_name=profile.name,
                candidate_email=profile.email,
                role_title=job.role_title,
                company_name=job.company_name,
            )
            log_activity("review", "candidate_approved", f"{profile.name} approved for {job.role_title} — offer email sent", {"candidate_id": str(cand_uuid), "job_id": str(job_uuid)})
    elif decision.final_human_decision == "rejected":
        from backend.db.models import CandidateProfile
        from backend.service.activity_service import log_activity
        profile = db.query(CandidateProfile).filter(CandidateProfile.id == cand_uuid).first()
        job = db.query(HiringRequest).filter(HiringRequest.id == job_uuid).first()
        if profile and job:
            log_activity("review", "candidate_rejected", f"{profile.name} rejected for {job.role_title}", {"candidate_id": str(cand_uuid), "job_id": str(job_uuid)})

    from backend.routes.sse import broadcast_invalidation
    broadcast_invalidation(["reviews", "candidates", "audit", "activity"], f"Review: {payload.action.value}")
    cache_delete_pattern("cache:reviews:*")
    cache_delete_pattern("cache:candidates:*")
    cache_delete_pattern("cache:audit:*")

    return HumanReviewResponse(
        status="success",
        candidate_id=payload.candidate_id,
        job_id=payload.job_id,
        action_taken=payload.action.value,
        reviewer_role=payload.reviewer_role,
        message=f"Decision recorded: {decision.status.value}",
    )


@router.get("/candidate/{candidate_id}/audit")
def get_candidate_audit(candidate_id: str, db: Session = Depends(get_db)):
    """Get immutable audit trail for a candidate."""
    try:
        cand_uuid = uuid.UUID(candidate_id)
    except ValueError:
        raise HTTPException(status_code=400, detail="Invalid candidate_id format")

    cache_key = f"cache:audit:candidate:{candidate_id}"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    logs = get_audit_trail(db, cand_uuid)
    response = [
        {
            "id": str(log.id),
            "event_type": log.event_type.value,
            "candidate_id": str(log.candidate_id),
            "job_id": str(log.job_id),
            "actor_role": log.actor_role.value if log.actor_role else None,
            "event_data": log.event_data,
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }
        for log in logs
    ]
    cache_set(cache_key, json.dumps(response), ttl_seconds=180)
    return response


@router.get("/audit")
def get_all_audit_logs(db: Session = Depends(get_db)):
    """Get all audit logs across all candidates, ordered by most recent."""
    cache_key = "cache:audit:all"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    from backend.db.models import AuditLog, CandidateProfile
    logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).all()
    response = [
        {
            "id": str(log.id),
            "event_type": log.event_type.value,
            "candidate_id": str(log.candidate_id),
            "job_id": str(log.job_id),
            "actor_role": log.actor_role.value if log.actor_role else None,
            "event_data": log.event_data,
            "created_at": log.created_at.isoformat() if log.created_at else None,
        }
        for log in logs
    ]
    cache_set(cache_key, json.dumps(response), ttl_seconds=120)
    return response
