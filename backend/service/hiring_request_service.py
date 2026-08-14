from __future__ import annotations
from sqlalchemy.orm import Session
from backend.db.models import HiringRequest, JobDistribution, RequestStatus, DistributionStatus
from backend.schema.hiring_request import HiringRequestCreate
import uuid


def create_hiring_request(db: Session, payload: HiringRequestCreate) -> HiringRequest:
    """Persist a new hiring request in DRAFT state."""

    request = HiringRequest(
        company_name              = payload.company_name,
        role_title                = payload.role_title,
        department                = payload.department,
        experience_min            = payload.experience_min,
        experience_max            = payload.experience_max,
        required_skills           = payload.required_skills,
        preferred_skills          = payload.preferred_skills or [],
        raw_job_description       = payload.job_description,
        optimized_job_description = None,              # filled after AI runs
        employment_type           = payload.employment_type.value,
        work_mode                 = payload.work_mode.value,
        location                  = payload.location,
        salary_min                = payload.salary_min,
        salary_max                = payload.salary_max,
        hiring_urgency            = payload.hiring_urgency.value,
        posting_config            = payload.posting_config.model_dump(),
        status                    = RequestStatus.draft,
    )

    db.add(request)
    db.commit()
    db.refresh(request)
    return request


def update_optimized_description(
    db: Session,
    job_id: uuid.UUID,
    optimized_jd: str
) -> None:
    """Save AI-optimized job description back to the hiring request."""
    db.query(HiringRequest).filter(
        HiringRequest.id == job_id
    ).update({"optimized_job_description": optimized_jd})
    db.commit()


def activate_hiring_request(db: Session, job_id: uuid.UUID) -> None:
    """Move request from DRAFT → ACTIVE after distribution is triggered."""
    db.query(HiringRequest).filter(
        HiringRequest.id == job_id
    ).update({"status": RequestStatus.active})
    db.commit()


def update_request_status(db: Session, job_id: uuid.UUID, new_status: str) -> HiringRequest | None:
    """Update lifecycle state of a hiring request."""
    request = db.query(HiringRequest).filter(HiringRequest.id == job_id).first()
    if not request:
        return None
    request.status = new_status
    db.commit()
    db.refresh(request)
    return request


def get_hiring_request(db: Session, job_id: uuid.UUID) -> HiringRequest | None:
    return db.query(HiringRequest).filter(HiringRequest.id == job_id).first()


# ─────────────────────────────────────────────
# DISTRIBUTION RECORDS
# ─────────────────────────────────────────────

def create_distribution_records(
    db: Session,
    job_id: uuid.UUID,
    platforms: list[str]
) -> list[JobDistribution]:
    """Create one distribution record per selected platform."""
    records = []
    for platform in platforms:
        record = JobDistribution(
            job_id   = job_id,
            platform = platform,
            status   = DistributionStatus.queued,
        )
        db.add(record)
        records.append(record)

    db.commit()
    return records


def update_distribution_record(
    db: Session,
    job_id: uuid.UUID,
    platform: str,
    status: str,
    content: str = None,
    post_url: str = None,
    failure_reason: str = None,
) -> None:
    record = db.query(JobDistribution).filter(
        JobDistribution.job_id   == job_id,
        JobDistribution.platform == platform,
    ).first()

    if not record:
        return

    record.status = status
    if content:
        record.content = content
    if post_url:
        record.post_url = post_url
    if failure_reason:
        record.failure_reason = failure_reason
        record.retry_count += 1

    db.commit()


def get_distributions_for_job(
    db: Session,
    job_id: uuid.UUID
) -> list[JobDistribution]:
    return db.query(JobDistribution).filter(
        JobDistribution.job_id == job_id
    ).all()
