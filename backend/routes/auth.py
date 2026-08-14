"""
Auth routes — register, login, logout, refresh, me.
Uses bcrypt for password hashing and JWT for tokens.
Redis is used (when available) to blacklist tokens on logout.
"""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session

import bcrypt
from jose import JWTError, jwt

from backend.db.database import get_db
from backend.db.models import User
from backend.schema.auth import (
    LoginRequest,
    RegisterRequest,
    RefreshRequest,
    TokenResponse,
    UserPublic,
)
from backend.utils.jwt_handler import (
    create_access_token,
    create_refresh_token,
    decode_token,
    get_current_user,
    CREDENTIALS_EXCEPTION,
)
from backend.utils.redis_client import blacklist_token
from backend.utils.setting import Settings

settings = Settings()
router = APIRouter(prefix="/auth", tags=["Auth"])


# ──────────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────────

def _hash_password(plain: str) -> str:
    return bcrypt.hashpw(plain.encode(), bcrypt.gensalt()).decode()


def _verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode(), hashed.encode())


# ──────────────────────────────────────────────
# POST /auth/register
# ──────────────────────────────────────────────

@router.post("/register", response_model=TokenResponse, status_code=201)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    """Create a new user account and return tokens immediately."""
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        full_name       = payload.full_name,
        company         = payload.company,
        email           = payload.email,
        hashed_password = _hash_password(payload.password),
        role            = payload.role,
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    return _build_token_response(user)


# ──────────────────────────────────────────────
# POST /auth/login
# ──────────────────────────────────────────────

@router.post("/login", response_model=TokenResponse)
def login(payload: LoginRequest, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    """Authenticate with email + password and return tokens."""
    user = db.query(User).filter(User.email == payload.email).first()

    if not user or not _verify_password(payload.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated. Contact support.",
        )

    background_tasks.add_task(_warm_cache)
    return _build_token_response(user)


# ──────────────────────────────────────────────
# POST /auth/logout
# ──────────────────────────────────────────────

@router.post("/logout")
def logout(current_user: dict = Depends(get_current_user)):
    """Blacklist the current access token so it can't be reused."""
    jti = current_user.get("jti")
    exp = current_user.get("exp")

    if jti and exp:
        now_ts = int(datetime.now(timezone.utc).timestamp())
        ttl = max(exp - now_ts, 0)
        blacklist_token(jti, ttl)

    return {"message": "Logged out successfully."}


# ──────────────────────────────────────────────
# POST /auth/refresh
# ──────────────────────────────────────────────

@router.post("/refresh", response_model=TokenResponse)
def refresh_tokens(payload: RefreshRequest, db: Session = Depends(get_db)):
    """Exchange a valid refresh token for a new access + refresh token pair."""
    try:
        data = decode_token(payload.refresh_token)
    except HTTPException:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )

    if data.get("type") != "refresh":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token is not a refresh token.",
        )

    user = db.query(User).filter(User.id == data["sub"]).first()
    if not user or not user.is_active:
        raise CREDENTIALS_EXCEPTION

    return _build_token_response(user)


# ──────────────────────────────────────────────
# GET /auth/me
# ──────────────────────────────────────────────

@router.get("/me", response_model=UserPublic)
def me(current_user: dict = Depends(get_current_user), db: Session = Depends(get_db)):
    """Return the currently authenticated user's profile."""
    user = db.query(User).filter(User.id == current_user["user_id"]).first()
    if not user:
        raise CREDENTIALS_EXCEPTION
    return user


# ──────────────────────────────────────────────
# Internal helper
# ──────────────────────────────────────────────

def _build_token_response(user: User) -> TokenResponse:
    return TokenResponse(
        access_token  = create_access_token(str(user.id), user.email, user.role),
        refresh_token = create_refresh_token(str(user.id)),
        user          = UserPublic(
            id        = str(user.id),
            full_name = user.full_name,
            company   = user.company,
            email     = user.email,
            role      = user.role,
            is_active = user.is_active,
        ),
    )



def _warm_cache():
    """Pre-populate Redis cache with main list data so first page loads are instant."""
    import json
    from backend.db.database import SessionLocal
    from backend.utils.redis_client import cache_set, cache_get

    # Skip if already warm
    if cache_get("cache:hiring_requests:list"):
        return

    db = SessionLocal()
    try:
        from backend.db.models import HiringRequest, Interview, InterviewCandidate, ExamSession, ExamStatus, CandidateProfile, CandidateScore, AuditLog, ActivityLog

        # Warm hiring requests list
        jobs = db.query(HiringRequest).order_by(HiringRequest.created_at.desc()).all()
        jobs_data = [
            {
                "id": str(j.id), "company_name": j.company_name, "role_title": j.role_title,
                "department": j.department, "experience_min": j.experience_min,
                "experience_max": j.experience_max, "required_skills": j.required_skills,
                "preferred_skills": j.preferred_skills, "raw_job_description": j.raw_job_description,
                "optimized_job_description": j.optimized_job_description,
                "employment_type": j.employment_type, "work_mode": j.work_mode,
                "location": j.location, "salary_min": j.salary_min, "salary_max": j.salary_max,
                "hiring_urgency": j.hiring_urgency, "status": j.status,
                "posting_config": j.posting_config,
                "created_at": j.created_at.isoformat() if j.created_at else None,
            }
            for j in jobs
        ]
        cache_set("cache:hiring_requests:list", json.dumps(jobs_data, default=str), ttl_seconds=120)

        # Warm interviews list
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
                "interview_id": str(iv.id), "job_id": str(iv.job_id),
                "role_title": job.role_title if job else "Unknown",
                "company_name": job.company_name if job else "",
                "status": iv.status.value, "candidates": candidate_list,
                "total_candidates": len(candidate_list),
                "created_at": iv.created_at.isoformat() if iv.created_at else None,
            })
        cache_set("cache:interviews:list", json.dumps({"interviews": results, "total": len(results)}), ttl_seconds=120)

        # Warm audit logs
        logs = db.query(AuditLog).order_by(AuditLog.created_at.desc()).all()
        audit_data = [
            {
                "id": str(log.id), "event_type": log.event_type.value,
                "candidate_id": str(log.candidate_id), "job_id": str(log.job_id),
                "actor_role": log.actor_role.value if log.actor_role else None,
                "event_data": log.event_data,
                "created_at": log.created_at.isoformat() if log.created_at else None,
            }
            for log in logs
        ]
        cache_set("cache:audit:all", json.dumps(audit_data), ttl_seconds=120)

        # Warm activity feed
        activity_logs = db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(50).all()
        activity_data = [
            {
                "id": str(log.id), "event": log.event, "stage": log.stage,
                "message": log.message, "metadata": log.event_meta,
                "created_at": log.created_at.isoformat() if log.created_at else None,
            }
            for log in activity_logs
        ]
        cache_set("cache:activity:feed:50", json.dumps(activity_data), ttl_seconds=60)
    except Exception:
        pass  # Non-critical — pages still work, just slower on first hit
    finally:
        db.close()
