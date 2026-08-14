"""
JWT helpers — create and verify access / refresh tokens.
Each token carries a `jti` (JWT ID) so we can blacklist it on logout.
"""
import uuid
from datetime import datetime, timedelta, timezone
from typing import Optional

from jose import JWTError, jwt
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from backend.utils.setting import Settings
from backend.utils.redis_client import is_token_blacklisted

settings = Settings()
bearer_scheme = HTTPBearer(auto_error=False)

CREDENTIALS_EXCEPTION = HTTPException(
    status_code=status.HTTP_401_UNAUTHORIZED,
    detail="Could not validate credentials",
    headers={"WWW-Authenticate": "Bearer"},
)


# ──────────────────────────────────────────────
# Token creation
# ──────────────────────────────────────────────

def _make_token(data: dict, expires_delta: timedelta) -> str:
    payload = data.copy()
    payload.update({
        "jti": str(uuid.uuid4()),
        "exp": datetime.now(timezone.utc) + expires_delta,
        "iat": datetime.now(timezone.utc),
    })
    return jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.ALGORITHM)


def create_access_token(user_id: str, email: str, role: str) -> str:
    return _make_token(
        {"sub": user_id, "email": email, "role": role, "type": "access"},
        timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES),
    )


def create_refresh_token(user_id: str) -> str:
    return _make_token(
        {"sub": user_id, "type": "refresh"},
        timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS),
    )


# ──────────────────────────────────────────────
# Token verification
# ──────────────────────────────────────────────

def decode_token(token: str) -> dict:
    """Decode and validate a JWT. Raises HTTP 401 on any problem."""
    try:
        payload = jwt.decode(token, settings.JWT_SECRET_KEY, algorithms=[settings.ALGORITHM])
    except JWTError:
        raise CREDENTIALS_EXCEPTION

    jti: Optional[str] = payload.get("jti")
    if jti and is_token_blacklisted(jti):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token has been revoked",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return payload


# ──────────────────────────────────────────────
# FastAPI dependency — current user
# ──────────────────────────────────────────────

def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(bearer_scheme),
) -> dict:
    """Dependency: extracts and validates the Bearer token from the Authorization header."""
    if not credentials:
        raise CREDENTIALS_EXCEPTION

    payload = decode_token(credentials.credentials)

    if payload.get("type") != "access":
        raise CREDENTIALS_EXCEPTION

    user_id: Optional[str] = payload.get("sub")
    if not user_id:
        raise CREDENTIALS_EXCEPTION

    return {
        "user_id": user_id,
        "email": payload.get("email"),
        "role": payload.get("role"),
        "jti": payload.get("jti"),
        "exp": payload.get("exp"),
    }


def require_role(*allowed_roles: str):
    """Dependency factory: require the current user to have one of the specified roles."""
    def _checker(current_user: dict = Depends(get_current_user)) -> dict:
        if current_user["role"] not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Role '{current_user['role']}' is not permitted for this resource.",
            )
        return current_user
    return _checker
