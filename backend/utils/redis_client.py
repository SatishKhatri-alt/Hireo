from __future__ import annotations
"""
Redis client — JWT token blacklisting + general caching.
Connects to the Redis container defined in docker-compose.yml.

URL format (with password):  redis://:hireo_redis_secret@localhost:6379/0
Falls back gracefully if Redis is down — auth still works, blacklisting is skipped.
"""
import logging
import redis
from backend.utils.setting import Settings

logger = logging.getLogger(__name__)
settings = Settings()

_redis_client: redis.Redis | None = None
_redis_unavailable: bool = False   # stop retrying after first confirmed failure


def get_redis() -> redis.Redis | None:
    """Return a shared Redis connection, or None if Redis is not configured/available."""
    global _redis_client, _redis_unavailable

    # Already connected
    if _redis_client is not None:
        return _redis_client

    # Previously confirmed unavailable — don't keep hammering
    if _redis_unavailable:
        return None

    if not settings.REDIS_URL:
        logger.warning("REDIS_URL not set — token blacklisting disabled.")
        _redis_unavailable = True
        return None

    try:
        # from_url handles redis://:password@host:port/db correctly
        client = redis.from_url(
            settings.REDIS_URL,
            decode_responses=True,
            socket_connect_timeout=3,
            socket_timeout=3,
        )
        client.ping()
        _redis_client = client
        logger.info("✅ Redis connected: %s", _safe_url(settings.REDIS_URL))
        return _redis_client
    except redis.AuthenticationError as exc:
        logger.error("❌ Redis auth failed — check REDIS_PASSWORD in .env matches docker-compose.yml: %s", exc)
        _redis_unavailable = True
        return None
    except (redis.ConnectionError, redis.TimeoutError) as exc:
        logger.warning("⚠️  Redis unavailable (%s) — is the container running? Token blacklisting disabled.", exc)
        _redis_unavailable = True
        return None
    except Exception as exc:
        logger.warning("⚠️  Redis error (%s) — token blacklisting disabled.", exc)
        _redis_unavailable = True
        return None


def reset_redis_connection() -> None:
    """Force a reconnect attempt on next call (useful after docker restart)."""
    global _redis_client, _redis_unavailable
    _redis_client = None
    _redis_unavailable = False


# ──────────────────────────────────────────────
# Token blacklisting (logout)
# ──────────────────────────────────────────────

def blacklist_token(jti: str, ttl_seconds: int) -> None:
    """Add a JWT ID to the blacklist with a TTL matching its remaining lifetime."""
    if ttl_seconds <= 0:
        return
    r = get_redis()
    if r:
        try:
            r.setex(f"bl:{jti}", ttl_seconds, "1")
        except Exception as exc:
            logger.warning("Redis blacklist write failed: %s", exc)


def is_token_blacklisted(jti: str) -> bool:
    """Return True if this JWT ID has been blacklisted (user logged out)."""
    r = get_redis()
    if r:
        try:
            return r.exists(f"bl:{jti}") == 1
        except Exception as exc:
            logger.warning("Redis blacklist check failed: %s", exc)
    return False


# ──────────────────────────────────────────────
# Generic cache helpers
# ──────────────────────────────────────────────

def cache_set(key: str, value: str, ttl_seconds: int = 300) -> None:
    r = get_redis()
    if r:
        try:
            r.setex(key, ttl_seconds, value)
        except Exception as exc:
            logger.warning("Redis cache_set failed: %s", exc)


def cache_get(key: str) -> str | None:
    r = get_redis()
    if r:
        try:
            return r.get(key)
        except Exception as exc:
            logger.warning("Redis cache_get failed: %s", exc)
    return None


def cache_delete(key: str) -> None:
    r = get_redis()
    if r:
        try:
            r.delete(key)
        except Exception as exc:
            logger.warning("Redis cache_delete failed: %s", exc)


def cache_delete_pattern(pattern: str) -> None:
    """Delete all keys matching a glob pattern (e.g. 'cache:candidates:*')."""
    r = get_redis()
    if r:
        try:
            cursor = 0
            while True:
                cursor, keys = r.scan(cursor=cursor, match=pattern, count=100)
                if keys:
                    r.delete(*keys)
                if cursor == 0:
                    break
        except Exception as exc:
            logger.warning("Redis cache_delete_pattern failed: %s", exc)


# ──────────────────────────────────────────────
# Internal helpers
# ──────────────────────────────────────────────

def _safe_url(url: str) -> str:
    """Hide the password from log output."""
    import re
    return re.sub(r":([^@]+)@", ":***@", url)
