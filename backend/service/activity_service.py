"""Activity logging service — pipeline visibility."""
from typing import Optional
from backend.db.database import SessionLocal
from backend.db.models import ActivityLog


def log_activity(stage: str, event: str, message: str, metadata: Optional[dict] = None):
    """Log a pipeline activity event. Opens its own session to work from anywhere."""
    db = SessionLocal()
    try:
        log = ActivityLog(stage=stage, event=event, message=message, event_meta=metadata)
        db.add(log)
        db.commit()
    finally:
        db.close()
