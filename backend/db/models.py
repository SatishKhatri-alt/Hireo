import uuid
from sqlalchemy import (
    Column, String, Integer, Text, Boolean,
    DateTime, Enum as SAEnum, JSON, Float, func
)
from sqlalchemy.dialects.postgresql import UUID
from backend.db.database import Base
import enum


# ─────────────────────────────────────────────
# ENUMS — LAYER 1
# ─────────────────────────────────────────────

class EmploymentType(str, enum.Enum):
    full_time  = "full_time"
    part_time  = "part_time"
    contract   = "contract"
    internship = "internship"


class WorkMode(str, enum.Enum):
    remote   = "remote"
    on_site  = "on_site"
    hybrid   = "hybrid"


class HiringUrgency(str, enum.Enum):
    normal   = "normal"
    urgent   = "urgent"
    critical = "critical"


class RequestStatus(str, enum.Enum):
    draft    = "draft"
    active   = "active"
    paused   = "paused"
    closed   = "closed"
    archived = "archived"


class DistributionStatus(str, enum.Enum):
    queued    = "queued"
    posted    = "posted"
    failed    = "failed"
    scheduled = "scheduled"


# ─────────────────────────────────────────────
# ENUMS — LAYER 2
# ─────────────────────────────────────────────

class CandidateStatus(str, enum.Enum):
    received   = "received"
    processing = "processing"
    scored     = "scored"
    shortlisted = "shortlisted"
    rejected   = "rejected"


class CandidateDecision(str, enum.Enum):
    shortlist  = "shortlist"
    review     = "review"
    borderline = "borderline"
    reject     = "reject"


# ─────────────────────────────────────────────
# ENUMS — LAYER 3
# ─────────────────────────────────────────────

class ExamStatus(str, enum.Enum):
    not_started = "not_started"
    in_progress = "in_progress"
    completed   = "completed"
    abandoned   = "abandoned"


class QuestionType(str, enum.Enum):
    mcq          = "mcq"
    short_answer = "short_answer"
    coding       = "coding"
    scenario     = "scenario"
    system_design = "system_design"
    open_ended   = "open_ended"
    simulation   = "simulation"


class HireRecommendation(str, enum.Enum):
    strong_hire      = "strong_hire"
    hire             = "hire"
    conditional_hire = "conditional_hire"
    hold             = "hold"
    no_hire          = "no_hire"


# ─────────────────────────────────────────────
# ENUMS — LAYER 4
# ─────────────────────────────────────────────

class ReviewStatus(str, enum.Enum):
    pending_review      = "pending_review"
    under_review        = "under_review"
    approved            = "approved"
    rejected            = "rejected"
    overridden          = "overridden"
    escalated           = "escalated"
    senior_review       = "senior_review_pending"


class ReviewerRole(str, enum.Enum):
    hr_reviewer          = "hr_reviewer"
    technical_reviewer   = "technical_reviewer"
    hiring_manager       = "hiring_manager"
    compliance_officer   = "compliance_officer"
    system_admin         = "system_admin"


class OverrideType(str, enum.Enum):
    promote                  = "promote"
    demote                   = "demote"
    reject_despite_high_score = "reject_despite_high_score"
    approve_despite_low_score = "approve_despite_low_score"


class AuditEventType(str, enum.Enum):
    reviewed   = "reviewed"
    approved   = "approved"
    rejected   = "rejected"
    overridden = "overridden"
    escalated  = "escalated"


# ─────────────────────────────────────────────
# AUTH — USER MODEL
# ─────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    full_name      = Column(String(255), nullable=False)
    company        = Column(String(255), nullable=True)
    email          = Column(String(255), unique=True, nullable=False, index=True)
    hashed_password = Column(String(255), nullable=False)
    role           = Column(String(50), default="hiring_manager", nullable=False)
    is_active      = Column(Boolean, default=True)
    created_at     = Column(DateTime(timezone=True), server_default=func.now())
    updated_at     = Column(DateTime(timezone=True), onupdate=func.now())


# ─────────────────────────────────────────────
# LAYER 1 — HIRING REQUEST MODEL
# ─────────────────────────────────────────────

class HiringRequest(Base):
    __tablename__ = "hiring_requests"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)

    company_name            = Column(String(255), nullable=False)
    role_title              = Column(String(255), nullable=False)
    department              = Column(String(100), nullable=True)

    experience_min          = Column(Integer, nullable=False)
    experience_max          = Column(Integer, nullable=False)

    required_skills         = Column(JSON, nullable=False)
    preferred_skills        = Column(JSON, nullable=True)

    raw_job_description       = Column(Text, nullable=False)
    optimized_job_description = Column(Text, nullable=True)

    employment_type         = Column(SAEnum(EmploymentType), nullable=False)
    work_mode               = Column(SAEnum(WorkMode), nullable=False)
    location                = Column(String(255), nullable=True)
    salary_min              = Column(Integer, nullable=True)
    salary_max              = Column(Integer, nullable=True)
    hiring_urgency          = Column(SAEnum(HiringUrgency), default=HiringUrgency.normal)

    posting_config          = Column(JSON, nullable=False)

    status = Column(SAEnum(RequestStatus), default=RequestStatus.draft, nullable=False)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(DateTime(timezone=True), onupdate=func.now())


# ─────────────────────────────────────────────
# LAYER 1 — JOB DISTRIBUTION MODEL
# ─────────────────────────────────────────────

class JobDistribution(Base):
    __tablename__ = "job_distributions"

    id          = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id      = Column(UUID(as_uuid=True), nullable=False)
    platform    = Column(String(50), nullable=False)
    content     = Column(Text, nullable=True)
    status      = Column(SAEnum(DistributionStatus), default=DistributionStatus.queued)
    post_url    = Column(String(500), nullable=True)
    scheduled_at = Column(DateTime(timezone=True), nullable=True)
    posted_at    = Column(DateTime(timezone=True), nullable=True)
    failure_reason = Column(Text, nullable=True)
    retry_count  = Column(Integer, default=0)
    created_at   = Column(DateTime(timezone=True), server_default=func.now())


# ─────────────────────────────────────────────
# LAYER 2 — CANDIDATE PROFILE
# ─────────────────────────────────────────────

class CandidateProfile(Base):
    __tablename__ = "candidate_profiles"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id          = Column(UUID(as_uuid=True), nullable=False)

    name            = Column(String(255), nullable=False)
    email           = Column(String(255), nullable=False)
    phone           = Column(String(50), nullable=True)

    resume_raw_text = Column(Text, nullable=True)
    parsed_resume   = Column(JSON, nullable=True)
    resume_file_url = Column(String(500), nullable=True)

    github_url      = Column(String(500), nullable=True)
    portfolio_url   = Column(String(500), nullable=True)
    linkedin_url    = Column(String(500), nullable=True)
    cover_note      = Column(Text, nullable=True)

    status          = Column(SAEnum(CandidateStatus), default=CandidateStatus.received)
    submitted_at    = Column(DateTime(timezone=True), server_default=func.now())
    updated_at      = Column(DateTime(timezone=True), onupdate=func.now())


# ─────────────────────────────────────────────
# LAYER 2 — CANDIDATE SCORES
# ─────────────────────────────────────────────

class CandidateScore(Base):
    __tablename__ = "candidate_scores"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    candidate_id    = Column(UUID(as_uuid=True), nullable=False)
    job_id          = Column(UUID(as_uuid=True), nullable=False)

    final_score              = Column(Float, nullable=True)
    skill_match_score        = Column(Float, nullable=True)
    experience_depth_score   = Column(Float, nullable=True)
    project_quality_score    = Column(Float, nullable=True)
    github_activity_score    = Column(Float, nullable=True)
    domain_alignment_score   = Column(Float, nullable=True)
    communication_score      = Column(Float, nullable=True)
    portfolio_quality_score  = Column(Float, nullable=True)

    decision        = Column(SAEnum(CandidateDecision), nullable=True)
    ai_reasoning    = Column(Text, nullable=True)
    skills_matched  = Column(JSON, nullable=True)
    skills_missing  = Column(JSON, nullable=True)
    red_flags       = Column(JSON, nullable=True)
    strengths       = Column(JSON, nullable=True)
    weaknesses      = Column(JSON, nullable=True)
    confidence      = Column(Float, nullable=True)
    score_weights_used = Column(JSON, nullable=True)

    scored_at       = Column(DateTime(timezone=True), server_default=func.now())


# ─────────────────────────────────────────────
# LAYER 2.5 — INTERVIEW (per-job)
# ─────────────────────────────────────────────

class InterviewStatus(str, enum.Enum):
    open       = "open"
    closed     = "closed"


class InterviewCandidateStatus(str, enum.Enum):
    invited    = "invited"
    confirmed  = "confirmed"
    completed  = "completed"
    cancelled  = "cancelled"


class Interview(Base):
    """One interview per job — created when the job is created."""
    __tablename__ = "interviews"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    job_id       = Column(UUID(as_uuid=True), nullable=False, unique=True)
    status       = Column(SAEnum(InterviewStatus), default=InterviewStatus.open)
    blueprint    = Column(JSON, nullable=True)   # exam blueprint (levels, cutoffs, types)
    questions    = Column(JSON, nullable=True)   # all 5 levels of questions {"L1": [...], "L2": [...], ...}
    created_at   = Column(DateTime(timezone=True), server_default=func.now())


class InterviewCandidate(Base):
    """Candidates invited to a job's interview (score > 50%)."""
    __tablename__ = "interview_candidates"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    interview_id    = Column(UUID(as_uuid=True), nullable=False)
    candidate_id    = Column(UUID(as_uuid=True), nullable=False)
    status          = Column(SAEnum(InterviewCandidateStatus), default=InterviewCandidateStatus.invited)
    email_sent      = Column(Boolean, default=False)
    webhook_status  = Column(Integer, nullable=True)  # HTTP status from n8n
    invited_at      = Column(DateTime(timezone=True), server_default=func.now())
    completed_at    = Column(DateTime(timezone=True), nullable=True)


# ─────────────────────────────────────────────
# LAYER 3 — EXAM SESSION
# ─────────────────────────────────────────────

class ExamSession(Base):
    __tablename__ = "exam_sessions"

    id           = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    candidate_id = Column(UUID(as_uuid=True), nullable=False)
    job_id       = Column(UUID(as_uuid=True), nullable=False)
    blueprint    = Column(JSON, nullable=True)
    status       = Column(SAEnum(ExamStatus), default=ExamStatus.not_started)
    started_at   = Column(DateTime(timezone=True), nullable=True)
    completed_at = Column(DateTime(timezone=True), nullable=True)
    created_at   = Column(DateTime(timezone=True), server_default=func.now())


# ─────────────────────────────────────────────
# LAYER 3 — EXAM RESPONSES
# ─────────────────────────────────────────────

class ExamResponse(Base):
    __tablename__ = "exam_responses"

    id                 = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    session_id         = Column(UUID(as_uuid=True), nullable=False)
    level              = Column(Integer, nullable=False)
    question_id        = Column(UUID(as_uuid=True), nullable=True)
    question_text      = Column(Text, nullable=False)
    question_type      = Column(SAEnum(QuestionType), nullable=False)
    options            = Column(JSON, nullable=True)
    correct_answer     = Column(Text, nullable=True)
    candidate_response = Column(Text, nullable=True)
    score_awarded      = Column(Float, nullable=True)
    max_score          = Column(Float, nullable=True)
    ai_evaluation      = Column(Text, nullable=True)
    evaluated_at       = Column(DateTime(timezone=True), nullable=True)
    created_at         = Column(DateTime(timezone=True), server_default=func.now())


# ─────────────────────────────────────────────
# LAYER 3 — CANDIDATE EVALUATIONS
# ─────────────────────────────────────────────

class CandidateEvaluation(Base):
    __tablename__ = "candidate_evaluations"

    id                    = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    candidate_id          = Column(UUID(as_uuid=True), nullable=False)
    job_id                = Column(UUID(as_uuid=True), nullable=False)
    session_id            = Column(UUID(as_uuid=True), nullable=True)

    final_exam_score      = Column(Float, nullable=True)
    highest_level_reached = Column(Integer, nullable=True)
    level_results         = Column(JSON, nullable=True)
    scores_breakdown      = Column(JSON, nullable=True)
    skill_performance_map = Column(JSON, nullable=True)

    hire_recommendation   = Column(SAEnum(HireRecommendation), nullable=True)
    ai_evaluation_summary = Column(Text, nullable=True)
    strengths             = Column(JSON, nullable=True)
    weaknesses            = Column(JSON, nullable=True)
    confidence            = Column(Float, nullable=True)

    evaluated_at = Column(DateTime(timezone=True), server_default=func.now())


# ─────────────────────────────────────────────
# ACTIVITY LOG — Pipeline visibility
# ─────────────────────────────────────────────

class ActivityLog(Base):
    __tablename__ = "activity_logs"

    id         = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    event      = Column(String(100), nullable=False)
    stage      = Column(String(50), nullable=False)  # job, scoring, interview, email, review
    message    = Column(Text, nullable=False)
    event_meta = Column(JSON, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())


# ─────────────────────────────────────────────
# LAYER 4 — HIRING DECISIONS
# ─────────────────────────────────────────────

class HiringDecision(Base):
    __tablename__ = "hiring_decisions"

    id              = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    candidate_id    = Column(UUID(as_uuid=True), nullable=False)
    job_id          = Column(UUID(as_uuid=True), nullable=False)

    status               = Column(SAEnum(ReviewStatus), default=ReviewStatus.pending_review)
    ai_recommendation    = Column(SAEnum(HireRecommendation), nullable=True)
    final_human_decision = Column(String(20), nullable=True)

    decided_by_user_id   = Column(UUID(as_uuid=True), nullable=True)
    decided_by_role      = Column(SAEnum(ReviewerRole), nullable=True)

    override_applied      = Column(Boolean, default=False)
    override_type         = Column(SAEnum(OverrideType), nullable=True)
    override_justification = Column(Text, nullable=True)
    human_aligned_with_ai = Column(Boolean, nullable=True)

    combined_score      = Column(Float, nullable=True)
    combined_confidence = Column(Float, nullable=True)

    notes       = Column(Text, nullable=True)
    created_at  = Column(DateTime(timezone=True), server_default=func.now())
    decided_at  = Column(DateTime(timezone=True), nullable=True)


# ─────────────────────────────────────────────
# LAYER 4 — AUDIT LOGS (append-only)
# ─────────────────────────────────────────────

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id             = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    event_type     = Column(SAEnum(AuditEventType), nullable=False)
    candidate_id   = Column(UUID(as_uuid=True), nullable=False)
    job_id         = Column(UUID(as_uuid=True), nullable=False)
    actor_user_id  = Column(UUID(as_uuid=True), nullable=True)
    actor_role     = Column(SAEnum(ReviewerRole), nullable=True)
    event_data     = Column(JSON, nullable=False)
    created_at     = Column(DateTime(timezone=True), server_default=func.now())
