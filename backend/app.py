from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

load_dotenv()

from backend.db.database import engine, Base
from backend.db.models import *  # noqa: F401 — ensure all models registered with Base

app = FastAPI(title="Hireo", description="AI-Powered Hiring Intelligence Platform")

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Auth ─────────────────────────────────────
from backend.routes.auth import router as auth_router
app.include_router(auth_router)

# ── Core feature routers ─────────────────────
from backend.routes.hiring_request import router as hiring_router
from backend.routes.candidate import router as candidate_router
from backend.routes.exam import router as exam_router
from backend.routes.decision import router as decision_router

app.include_router(hiring_router)
app.include_router(candidate_router)
app.include_router(exam_router)
app.include_router(decision_router)

# ── SSE (real-time invalidation) ─────────────
from backend.routes.sse import router as sse_router
app.include_router(sse_router)


@app.get("/activity/feed")
def get_activity_feed(limit: int = 50):
    """Get recent pipeline activity events."""
    from backend.utils.redis_client import cache_get, cache_set
    import json

    cache_key = f"cache:activity:feed:{limit}"
    cached = cache_get(cache_key)
    if cached:
        return json.loads(cached)

    from backend.db.database import SessionLocal
    from backend.db.models import ActivityLog
    db = SessionLocal()
    try:
        logs = db.query(ActivityLog).order_by(ActivityLog.created_at.desc()).limit(limit).all()
        response = [
            {
                "id": str(log.id),
                "event": log.event,
                "stage": log.stage,
                "message": log.message,
                "metadata": log.event_meta,
                "created_at": log.created_at.isoformat() if log.created_at else None,
            }
            for log in logs
        ]
        cache_set(cache_key, json.dumps(response), ttl_seconds=60)
        return response
    finally:
        db.close()


@app.on_event("startup")
def on_startup():
    Base.metadata.create_all(bind=engine)


@app.get("/")
def root():
    return {"message": "Hireo API is running", "docs": "/docs"}
