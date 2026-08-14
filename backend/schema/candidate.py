from pydantic import BaseModel, Field, EmailStr, field_validator
from typing import List, Optional, Dict, Any
from enum import Enum
import uuid


# ─────────────────────────────────────────────
# ENUMS
# ─────────────────────────────────────────────

class ResumeFormat(str, Enum):
    pdf  = "pdf"
    docx = "docx"


# ─────────────────────────────────────────────
# APPLICATION INTAKE
# ─────────────────────────────────────────────

class CandidateApplicationCreate(BaseModel):
    job_id: str = Field(..., description="Active hiring request ID")
    name: str = Field(..., min_length=2, max_length=255)
    email: str = Field(..., description="Candidate email")
    phone: Optional[str] = None
    resume_base64: Optional[str] = Field(None, description="Base64-encoded resume file")
    resume_format: Optional[ResumeFormat] = ResumeFormat.pdf
    github_url: Optional[str] = None
    portfolio_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    cover_note: Optional[str] = None

    @field_validator("phone", "job_id", mode="before")
    @classmethod
    def coerce_to_str(cls, v):
        if v is not None and not isinstance(v, str):
            return str(v)
        return v

    @field_validator("phone", mode="after")
    @classmethod
    def clean_phone(cls, v):
        if v and (v == "[object Object]" or v.startswith("{")):
            return None
        return v or None


class CandidateApplicationResponse(BaseModel):
    status: str
    candidate_id: str
    message: str


# ─────────────────────────────────────────────
# SCORES OUTPUT
# ─────────────────────────────────────────────

class CandidateScoreResponse(BaseModel):
    candidate_id: str
    job_id: str
    name: str
    email: str
    final_score: Optional[float]
    skill_match_score: Optional[float]
    experience_depth_score: Optional[float]
    project_quality_score: Optional[float]
    github_activity_score: Optional[float]
    domain_alignment_score: Optional[float]
    communication_score: Optional[float]
    decision: Optional[str]
    strengths: Optional[List[str]]
    weaknesses: Optional[List[str]]
    skills_matched: Optional[List[str]]
    skills_missing: Optional[List[str]]
    red_flags: Optional[List[str]]
    ai_reasoning: Optional[str]
    confidence: Optional[float]


# ─────────────────────────────────────────────
# SHORTLIST RESPONSE
# ─────────────────────────────────────────────

class ShortlistResponse(BaseModel):
    job_id: str
    total_candidates: int
    shortlisted: int
    candidates: List[CandidateScoreResponse]
