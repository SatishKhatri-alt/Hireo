from __future__ import annotations
"""
Layer 4 — Decision Service
Handles human review, overrides, audit logging, and candidate dossier aggregation.
"""
import uuid
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from backend.db.models import (
    HiringDecision, AuditLog, CandidateProfile, CandidateScore,
    CandidateEvaluation, ReviewStatus, ReviewerRole, OverrideType,
    AuditEventType, HireRecommendation,
)


# ─────────────────────────────────────────────
# DECISION RECORD MANAGEMENT
# ─────────────────────────────────────────────

def create_decision_record(
    db: Session,
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
    ai_recommendation: str | None = None,
    combined_score: float | None = None,
    combined_confidence: float | None = None,
) -> HiringDecision:
    """Create a pending review record when a candidate completes Layer 3."""
    rec_map = {
        "strong_hire":      HireRecommendation.strong_hire,
        "hire":             HireRecommendation.hire,
        "conditional_hire": HireRecommendation.conditional_hire,
        "hold":             HireRecommendation.hold,
        "no_hire":          HireRecommendation.no_hire,
    }

    decision = HiringDecision(
        candidate_id        = candidate_id,
        job_id              = job_id,
        status              = ReviewStatus.pending_review,
        ai_recommendation   = rec_map.get(ai_recommendation) if ai_recommendation else None,
        combined_score      = combined_score,
        combined_confidence = combined_confidence,
    )
    db.add(decision)
    db.commit()
    db.refresh(decision)
    return decision


def get_decision_record(db: Session, candidate_id: uuid.UUID, job_id: uuid.UUID) -> HiringDecision | None:
    return db.query(HiringDecision).filter(
        HiringDecision.candidate_id == candidate_id,
        HiringDecision.job_id       == job_id,
    ).first()


def get_pending_reviews_for_job(db: Session, job_id: uuid.UUID) -> list[HiringDecision]:
    return db.query(HiringDecision).filter(
        HiringDecision.job_id == job_id,
        HiringDecision.status.in_([
            ReviewStatus.pending_review,
            ReviewStatus.under_review,
        ])
    ).all()


# ─────────────────────────────────────────────
# HUMAN REVIEW ACTIONS
# ─────────────────────────────────────────────

def process_review_action(
    db: Session,
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
    action: str,
    reviewer_role: str,
    reviewer_user_id: uuid.UUID | None,
    notes: str | None = None,
    override_type: str | None = None,
    override_justification: str | None = None,
) -> HiringDecision:
    """
    Process approve / reject / override / escalate action from a human reviewer.
    Always writes to audit log.
    """
    decision = get_decision_record(db, candidate_id, job_id)
    if not decision:
        # Auto-create if not yet created (e.g. direct review without exam)
        decision = create_decision_record(db, candidate_id, job_id)

    role_map = {
        "hr_reviewer":         ReviewerRole.hr_reviewer,
        "technical_reviewer":  ReviewerRole.technical_reviewer,
        "hiring_manager":      ReviewerRole.hiring_manager,
        "compliance_officer":  ReviewerRole.compliance_officer,
    }
    otype_map = {
        "promote":                    OverrideType.promote,
        "demote":                     OverrideType.demote,
        "reject_despite_high_score":  OverrideType.reject_despite_high_score,
        "approve_despite_low_score":  OverrideType.approve_despite_low_score,
    }

    # ── Map action → status ─────────────────────────────────────────
    if action == "approve":
        decision.status              = ReviewStatus.approved
        decision.final_human_decision = "approved"

    elif action == "reject":
        decision.status              = ReviewStatus.rejected
        decision.final_human_decision = "rejected"

    elif action == "override":
        decision.status               = ReviewStatus.overridden
        decision.override_applied     = True
        decision.override_type        = otype_map.get(override_type)
        decision.override_justification = override_justification
        # Override resolves to approve or demote based on type
        if override_type in ("promote", "approve_despite_low_score"):
            decision.final_human_decision = "approved"
        else:
            decision.final_human_decision = "rejected"

    elif action == "escalate":
        decision.status = ReviewStatus.escalated

    # ── Set reviewer info ───────────────────────────────────────────
    decision.decided_by_user_id  = reviewer_user_id
    decision.decided_by_role     = role_map.get(reviewer_role, ReviewerRole.hr_reviewer)
    decision.notes               = notes
    decision.decided_at          = datetime.now(timezone.utc)

    # ── Was human aligned with AI? ──────────────────────────────────
    if decision.ai_recommendation and decision.final_human_decision:
        ai_rec = decision.ai_recommendation.value
        human_approved = decision.final_human_decision == "approved"
        ai_positive    = ai_rec in ("strong_hire", "hire", "conditional_hire")
        decision.human_aligned_with_ai = (human_approved == ai_positive)

    db.commit()
    db.refresh(decision)

    # ── Write audit log ─────────────────────────────────────────────
    event_map = {
        "approve":  AuditEventType.approved,
        "reject":   AuditEventType.rejected,
        "override": AuditEventType.overridden,
        "escalate": AuditEventType.escalated,
    }

    _write_audit_log(
        db            = db,
        event_type    = event_map.get(action, AuditEventType.reviewed),
        candidate_id  = candidate_id,
        job_id        = job_id,
        actor_user_id = reviewer_user_id,
        actor_role    = role_map.get(reviewer_role),
        event_data    = {
            "action":                action,
            "notes":                 notes,
            "override_type":         override_type,
            "override_justification": override_justification,
            "ai_recommendation":     decision.ai_recommendation.value if decision.ai_recommendation else None,
            "final_human_decision":  decision.final_human_decision,
            "combined_score":        decision.combined_score,
        },
    )

    return decision


def mark_under_review(db: Session, candidate_id: uuid.UUID, job_id: uuid.UUID, reviewer_user_id: uuid.UUID | None, reviewer_role: str) -> None:
    """Mark a candidate as being actively reviewed (transition from pending → under_review)."""
    decision = get_decision_record(db, candidate_id, job_id)
    if decision and decision.status == ReviewStatus.pending_review:
        decision.status             = ReviewStatus.under_review
        decision.decided_by_user_id = reviewer_user_id
        role_map = {
            "hr_reviewer": ReviewerRole.hr_reviewer,
            "technical_reviewer": ReviewerRole.technical_reviewer,
            "hiring_manager": ReviewerRole.hiring_manager,
        }
        decision.decided_by_role = role_map.get(reviewer_role, ReviewerRole.hr_reviewer)
        db.commit()

        _write_audit_log(
            db            = db,
            event_type    = AuditEventType.reviewed,
            candidate_id  = candidate_id,
            job_id        = job_id,
            actor_user_id = reviewer_user_id,
            actor_role    = role_map.get(reviewer_role),
            event_data    = {"action": "started_review"},
        )


# ─────────────────────────────────────────────
# CANDIDATE DOSSIER AGGREGATION
# ─────────────────────────────────────────────

def build_candidate_dossier(
    db: Session,
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
) -> dict:
    """
    Aggregate Layer 2 + Layer 3 outputs into a unified dossier for HR dashboard.
    """
    from backend.db.models import Interview, InterviewCandidate

    profile    = db.query(CandidateProfile).filter(CandidateProfile.id == candidate_id).first()
    score      = db.query(CandidateScore).filter(CandidateScore.candidate_id == candidate_id).first()
    evaluation = db.query(CandidateEvaluation).filter(
        CandidateEvaluation.candidate_id == candidate_id,
        CandidateEvaluation.job_id == job_id,
    ).first()
    decision   = get_decision_record(db, candidate_id, job_id)

    # Interview status
    interview_status = None
    interview_email_sent = None
    interview = db.query(Interview).filter(Interview.job_id == job_id).first()
    if interview:
        ic = db.query(InterviewCandidate).filter(
            InterviewCandidate.interview_id == interview.id,
            InterviewCandidate.candidate_id == candidate_id,
        ).first()
        if ic:
            interview_status = ic.status.value
            interview_email_sent = ic.email_sent

    layer2_summary = None
    if score:
        layer2_summary = {
            "final_score":          score.final_score,
            "decision":             score.decision.value if score.decision else None,
            "strengths":            score.strengths or [],
            "weaknesses":           score.weaknesses or [],
            "skills_matched":       score.skills_matched or [],
            "skills_missing":       score.skills_missing or [],
            "ai_reasoning":         score.ai_reasoning,
            "confidence":           score.confidence,
            "score_breakdown": {
                "skill_match": score.skill_match_score,
                "experience": score.experience_depth_score,
                "projects": score.project_quality_score,
                "github": score.github_activity_score,
                "domain": score.domain_alignment_score,
                "communication": score.communication_score,
            },
        }

    layer3_summary = None
    if evaluation:
        layer3_summary = {
            "final_exam_score":      evaluation.final_exam_score,
            "highest_level_reached": evaluation.highest_level_reached,
            "hire_recommendation":   evaluation.hire_recommendation.value if evaluation.hire_recommendation else None,
            "skill_performance_map": evaluation.skill_performance_map or {},
            "ai_evaluation_summary": evaluation.ai_evaluation_summary,
            "level_results":         evaluation.level_results or {},
        }

    # Combined recommendation: use Layer 3 if available, else Layer 2
    combined_rec = None
    combined_conf = None
    if layer3_summary:
        combined_rec  = layer3_summary.get("hire_recommendation")
        combined_conf = evaluation.confidence if evaluation else None
    elif layer2_summary:
        score_val = layer2_summary.get("final_score", 0) or 0
        combined_rec = (
            "hire" if score_val >= 80
            else "conditional_hire" if score_val >= 60
            else "no_hire"
        )
        combined_conf = layer2_summary.get("confidence")

    return {
        "candidate_id":           str(candidate_id),
        "job_id":                 str(job_id),
        "name":                   profile.name if profile else "Unknown",
        "email":                  profile.email if profile else "",
        "layer2_summary":         layer2_summary,
        "layer3_summary":         layer3_summary,
        "combined_recommendation": combined_rec,
        "combined_confidence":    combined_conf,
        "review_status":          decision.status.value if decision else "pending_review",
        "interview_status":       interview_status,
        "interview_email_sent":   interview_email_sent,
    }


def get_job_review_queue(db: Session, job_id: uuid.UUID) -> list[dict]:
    """Return candidate dossiers only for candidates who completed the interview/exam."""
    from backend.db.models import ExamSession, ExamStatus as ES

    scores = db.query(CandidateScore).filter(
        CandidateScore.job_id == job_id,
        CandidateScore.final_score > 50,
    ).all()

    dossiers = []
    for s in scores:
        # Only include candidates who completed the exam
        exam = db.query(ExamSession).filter(
            ExamSession.candidate_id == s.candidate_id,
            ExamSession.job_id == job_id,
            ExamSession.status == ES.completed,
        ).first()
        if not exam:
            continue
        dossiers.append(build_candidate_dossier(db, s.candidate_id, job_id))

    dossiers.sort(key=lambda d: (d.get("layer2_summary") or {}).get("final_score", 0) or 0, reverse=True)
    return dossiers


# ─────────────────────────────────────────────
# AUDIT LOGGING
# ─────────────────────────────────────────────

def _write_audit_log(
    db: Session,
    event_type: AuditEventType,
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
    actor_user_id: uuid.UUID | None,
    actor_role,
    event_data: dict,
) -> AuditLog:
    log = AuditLog(
        event_type    = event_type,
        candidate_id  = candidate_id,
        job_id        = job_id,
        actor_user_id = actor_user_id,
        actor_role    = actor_role,
        event_data    = event_data,
    )
    db.add(log)
    db.commit()
    return log


def get_audit_trail(db: Session, candidate_id: uuid.UUID) -> list[AuditLog]:
    return db.query(AuditLog).filter(
        AuditLog.candidate_id == candidate_id
    ).order_by(AuditLog.created_at.asc()).all()


def get_job_audit_trail(db: Session, job_id: uuid.UUID) -> list[AuditLog]:
    return db.query(AuditLog).filter(
        AuditLog.job_id == job_id
    ).order_by(AuditLog.created_at.asc()).all()
