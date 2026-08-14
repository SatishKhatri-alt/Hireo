from pydantic_settings import BaseSettings
from dotenv import load_dotenv
from pathlib import Path

_PROJECT_ROOT = Path(__file__).parent.parent.parent.resolve()
load_dotenv(_PROJECT_ROOT / ".env", override=True)


class Settings(BaseSettings):
    DATABASE_URL: str
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""

    # ── JWT / Auth ──────────────────────────────────────────────
    JWT_SECRET_KEY: str = "hireo_change_me_in_production"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24        # 24 h
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7

    # ── Redis ───────────────────────────────────────────────────
    # Set REDIS_URL=redis://localhost:6379/0 in .env to enable
    REDIS_URL: str = ""

    # ── AI / External ───────────────────────────────────────────
    GROQ_API_KEY: str = ""
    N8N_WEBHOOK_URL: str = "http://localhost:5678/webhook/hireo-distribution"
    N8N_EXAM_INVITE_WEBHOOK_URL: str = "http://localhost:5678/webhook/hireo-exam-invite"
    API_BASE_URL: str = "http://localhost:8000"
    APPLICATION_FORM_URL: str = "https://docs.google.com/forms/d/e/1FAIpQLSc6narR7f7apyAuw13b3JsXL8P5Z6PvvN_LbgYkMSX_2ZtrzQ/viewform"

    model_config = {
        "env_file": str(_PROJECT_ROOT / ".env"),
        "env_file_encoding": "utf-8",
        "extra": "ignore",
    }
