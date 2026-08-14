from pydantic import BaseModel, Field, field_validator
from typing import List, Optional, Dict
from enum import Enum
import uuid


# ─────────────────────────────────────────────
# ENUMS
# ─────────────────────────────────────────────

class EmploymentType(str, Enum):
    full_time  = "full_time"
    part_time  = "part_time"
    contract   = "contract"
    internship = "internship"


class WorkMode(str, Enum):
    remote  = "remote"
    on_site = "on_site"
    hybrid  = "hybrid"


class HiringUrgency(str, Enum):
    normal   = "normal"
    urgent   = "urgent"
    critical = "critical"


class SupportedPlatform(str, Enum):
    linkedin  = "linkedin"
    discord   = "discord"
    twitter   = "twitter"
    facebook  = "facebook"
    instagram = "instagram"
    reddit    = "reddit"
    telegram  = "telegram"


# ─────────────────────────────────────────────
# PLATFORM SETTINGS
# ─────────────────────────────────────────────

class PlatformSettings(BaseModel):
    tone: str = Field(
        default="professional",
        description="professional | casual | technical | creative"
    )
    include_salary: bool = False
    schedule: str = Field(
        default="immediate",
        description="'immediate' or ISO datetime string e.g. '2026-06-01T09:00:00Z'"
    )


class PostingConfig(BaseModel):
    platforms: List[SupportedPlatform] = Field(
        ..., min_length=1,
        description="At least one platform must be selected"
    )
    platform_settings: Dict[str, PlatformSettings] = Field(
        default_factory=dict,
        description="Per-platform tone, salary, and schedule settings"
    )


# ─────────────────────────────────────────────
# HIRING REQUEST — INPUT
# ─────────────────────────────────────────────

class HiringRequestCreate(BaseModel):
    company_name: str = Field(..., min_length=2, max_length=255)
    role_title: str = Field(..., min_length=2, max_length=255)
    department: Optional[str] = Field(None, max_length=100)

    experience_min: int = Field(..., ge=0, le=30)
    experience_max: int = Field(..., ge=0, le=30)

    required_skills: List[str] = Field(..., min_length=1)
    preferred_skills: Optional[List[str]] = []

    job_description: str = Field(..., min_length=50)

    employment_type: EmploymentType
    work_mode: WorkMode
    location: Optional[str] = None

    salary_min: Optional[int] = Field(None, ge=0)
    salary_max: Optional[int] = Field(None, ge=0)

    hiring_urgency: HiringUrgency = HiringUrgency.normal

    posting_config: PostingConfig

    # ── validators ──────────────────────────────
    @field_validator("experience_max")
    @classmethod
    def max_must_be_gte_min(cls, v, info):
        if "experience_min" in info.data and v < info.data["experience_min"]:
            raise ValueError("experience_max must be >= experience_min")
        return v

    @field_validator("location")
    @classmethod
    def location_required_if_not_remote(cls, v, info):
        if "work_mode" in info.data and info.data["work_mode"] != WorkMode.remote and not v:
            raise ValueError("location is required for on_site and hybrid roles")
        return v

    @field_validator("salary_max")
    @classmethod
    def salary_max_gte_min(cls, v, info):
        if v is not None and "salary_min" in info.data:
            if info.data["salary_min"] is not None and v < info.data["salary_min"]:
                raise ValueError("salary_max must be >= salary_min")
        return v


# ─────────────────────────────────────────────
# HIRING REQUEST — RESPONSES
# ─────────────────────────────────────────────

class DistributionStatusItem(BaseModel):
    platform: str
    status: str


class HiringRequestCreateResponse(BaseModel):
    status: str
    request_id: str
    ai_status: str
    distribution_status: Dict[str, str]
    message: str


class HiringRequestStatusResponse(BaseModel):
    request_id: str
    role_title: str
    company_name: str
    status: str
    optimized_job_description: Optional[str]
    distributions: List[DistributionStatusItem]


class StatusUpdateRequest(BaseModel):
    status: str = Field(..., description="active | paused | closed | archived")
