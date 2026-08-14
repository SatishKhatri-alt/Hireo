# Hireo — Backend

Python/FastAPI backend for the Hireo hiring intelligence platform.

## Stack

| | |
|---|---|
| Framework | FastAPI + Uvicorn |
| ORM | SQLAlchemy 2 |
| Validation | Pydantic v2 |
| Auth | JWT (python-jose) + bcrypt |
| Cache | Redis |
| DB | PostgreSQL (Neon) |

## Structure

```
backend/
├── app.py              # FastAPI entry point, router registration, startup
├── routes/             # HTTP route handlers (thin — delegate to service)
│   ├── auth.py         # Register, login, token refresh
│   ├── hiring_request.py
│   ├── candidate.py
│   ├── exam.py
│   ├── decision.py
│   └── sse.py          # Server-Sent Events stream
├── service/            # Business logic layer
│   ├── hiring_request_service.py
│   ├── candidate_service.py
│   ├── exam_service.py
│   ├── decision_service.py
│   ├── distribution_service.py   # n8n webhook triggers
│   └── activity_service.py       # Activity log writes
├── schema/             # Pydantic request/response schemas
├── db/
│   ├── models.py       # SQLAlchemy ORM models
│   └── database.py     # Engine, SessionLocal, get_db dependency
└── utils/
    ├── setting.py      # Pydantic Settings — reads from .env
    ├── jwt_handler.py  # Token creation and verification
    └── redis_client.py # Redis connection and helpers
```

## Running

From the project root (`hireo/`):

```bash
uvicorn backend.app:app --host 0.0.0.0 --port 8000 --reload
```

- API → `http://localhost:8000`
- Swagger docs → `http://localhost:8000/docs`

> Use `--host 0.0.0.0` so n8n (running in Docker) can reach the backend via your LAN IP.

## API Routes

| Route | Description |
|-------|-------------|
| `POST /auth/register` | Create HR user account |
| `POST /auth/login` | Login, receive JWT tokens |
| `POST /auth/refresh` | Refresh access token |
| `POST /hiring-request/` | Create a new hiring request |
| `GET  /hiring-request/` | List all hiring requests |
| `GET  /hiring-request/{id}` | Get a specific request |
| `POST /candidate/` | Submit a candidate application |
| `POST /candidate/{id}/score` | Trigger LangGraph scoring pipeline |
| `POST /exam/{id}/setup` | Generate exam blueprint + questions |
| `POST /exam/{id}/submit` | Submit candidate exam answers |
| `POST /decision/{id}` | HR approve / reject / hold |
| `GET  /activity/feed` | Recent activity log (Redis-cached) |
| `GET  /sse/stream` | SSE stream for real-time dashboard updates |

## Database

Tables are auto-created on startup via `Base.metadata.create_all()`. For production, use Alembic migrations.

Key models: `User`, `HiringRequest`, `JobDistribution`, `Candidate`, `CandidateScore`, `Exam`, `ExamQuestion`, `ExamResponse`, `Decision`, `ActivityLog`.
