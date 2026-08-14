from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from enum import Enum
import uuid


# ─────────────────────────────────────────────
# DECISION REVIEW
# ─────────────────────────────────────────────

class ReviewAction(str, Enum):
    approve   = "approve"
    reject    = "reject"
    override  = "override"
    escalate  = "escalate"


class OverrideType(str, Enum):
    promote                   = "promote"
    demote                    = "demote"
    reject_despite_high_score = "reject_despite_high_score"
    approve_despite_low_score = "approve_despite_low_score"


class HumanReviewRequest(BaseModel):
    candidate_id: str
    job_id: str
    action: ReviewAction
    reviewer_role: str = Field(..., description="hr_reviewer | technical_reviewer | hiring_manager")
    reviewer_user_id: Optional[str] = None
    notes: Optional[str] = None
    override_type: Optional[OverrideType] = None
    override_justification: Optional[str] = Field(
        None,
        description="Required if action is override. Minimum 20 characters."
    )


class HumanReviewResponse(BaseModel):
    status: str
    candidate_id: str
    job_id: str
    action_taken: str
    reviewer_role: str
    message: str


# ─────────────────────────────────────────────
# CANDIDATE DOSSIER (aggregated view)
# ─────────────────────────────────────────────

class Layer2Summary(BaseModel):
    final_score: Optional[float]
    decision: Optional[str]
    strengths: Optional[List[str]]
    weaknesses: Optional[List[str]]
    skills_matched: Optional[List[str]]
    skills_missing: Optional[List[str]]
    ai_reasoning: Optional[str]
    confidence: Optional[float]
    score_breakdown: Optional[Dict[str, float]]


class Layer3Summary(BaseModel):
    final_exam_score: Optional[float]
    highest_level_reached: Optional[int]
    hire_recommendation: Optional[str]
    skill_performance_map: Optional[Dict[str, float]]
    ai_evaluation_summary: Optional[str]


class CandidateDossier(BaseModel):
    candidate_id: str
    job_id: str
    name: str
    email: str
    layer2_summary: Optional[Layer2Summary]
    layer3_summary: Optional[Layer3Summary]
    combined_recommendation: Optional[str]
    combined_confidence: Optional[float]
    review_status: str
    interview_status: Optional[str]
    interview_email_sent: Optional[bool]


# ─────────────────────────────────────────────
# JOB REVIEW QUEUE
# ─────────────────────────────────────────────

class JobReviewQueueResponse(BaseModel):
    job_id: str
    role_title: str
    total_candidates: int
    pending_review: int
    approved: int
    rejected: int
    candidates: List[CandidateDossier]
