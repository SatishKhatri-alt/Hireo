# Layer 1 — Recruitment Input & Distribution Layer
**Version:** 2.0
**Status:** Implementation Ready
**Layer Role:** Entry point of the Hireo hiring pipeline

---

## 1. Layer Purpose

Layer 1 is the **front door of the Hireo system**. Its job is to transform a human recruiter's hiring intent into a structured, machine-readable hiring profile — and then distribute that job to the right platforms automatically.

This layer handles everything from the moment an HR user fills out a hiring request form, to the moment polished job posts go live on LinkedIn, Discord, and other selected platforms.

---

## 2. System Boundaries

### This Layer IS Responsible For
- Collecting and validating hiring requirements from HR users
- Normalizing raw input into a structured job profile
- AI-assisted job description generation and optimization
- Letting users select target distribution platforms
- Triggering AI content generation for each selected platform
- Firing webhooks to n8n for automated social media posting
- Tracking job post lifecycle (draft → active → paused → closed)
- Returning distribution confirmation to the HR dashboard

### This Layer is NOT Responsible For
- Ranking or evaluating candidates (Layer 2)
- Running assessments (Layer 3)
- Human approval workflows (Layer 4)
- Generating resume embeddings or semantic matching
- Any post-hiring analytics (Layer 5)

---

## 3. End-to-End Flow

```
[HR User opens job creation form — Frontend]
            │
            ▼
[Fills hiring details + selects platforms]
            │
            ▼
[POST /hiring-request/create — FastAPI]
            │
            ├── Validation Service (experience range, required fields)
            │
            ├── Hiring Request saved to PostgreSQL
            │
            ▼
[AI Job Intelligence Service triggered]
            │
            ├── Generates optimized job description
            ├── Creates platform-specific post variants
            │     ├── LinkedIn → professional long-form
            │     ├── Discord → casual community post
            │     └── Twitter/X → short punchy format
            │
            ▼
[Distribution Planner]
            │
            ├── Immediate platforms → webhook fired now
            └── Scheduled platforms → queued for later
            │
            ▼
[n8n Webhook Receiver]
            │
            ├── Routes to LinkedIn API
            ├── Routes to Discord Bot
            └── Routes to Twitter/X API
            │
            ▼
[Confirmation returned → HR Dashboard updated]
```

---

## 4. Frontend Layer Contract

The Next.js frontend collects the following from the HR user:

### Job Details Form
| Field | Type | Required | Notes |
|-------|------|----------|-------|
| company_name | string | Yes | Pre-filled from org profile |
| role_title | string | Yes | e.g. "Senior Backend Engineer" |
| department | string | No | e.g. "Engineering", "Product" |
| experience_min | integer | Yes | Years (min) |
| experience_max | integer | Yes | Years (max) |
| required_skills | string[] | Yes | Min 1 skill |
| preferred_skills | string[] | No | Nice-to-have skills |
| job_description | string | Yes | Raw human-written JD |
| employment_type | enum | Yes | full_time / part_time / contract / internship |
| work_mode | enum | Yes | remote / on_site / hybrid |
| location | string | Conditional | Required if not fully remote |
| salary_min | integer | No | Optional for posting |
| salary_max | integer | No | Optional for posting |
| hiring_urgency | enum | No | normal / urgent / critical |

### Platform Selection (User Chooses)
| Platform | Post Format | Notes |
|----------|-------------|-------|
| LinkedIn | Professional long-form | MVP supported |
| Discord | Casual community format | MVP supported |
| Twitter/X | Short viral format | MVP supported |
| Reddit | Discussion post format | Post-MVP |
| Company website | Structured job page | Post-MVP |

For each selected platform, HR can configure:
- **Tone** — professional / casual / technical / creative
- **Schedule** — post immediately or schedule for a specific time
- **Include salary?** — yes / no toggle per platform

---

## 5. API Contract

### POST /hiring-request/create

**Request Body**
```json
{
  "company_name": "Acme Corp",
  "role_title": "Senior AI Engineer",
  "department": "Engineering",
  "experience_min": 3,
  "experience_max": 6,
  "required_skills": ["Python", "FastAPI", "LLMs"],
  "preferred_skills": ["LangChain", "Docker", "Kubernetes"],
  "job_description": "We are building the next generation of AI-powered hiring tools...",
  "employment_type": "full_time",
  "work_mode": "remote",
  "location": null,
  "salary_min": 80000,
  "salary_max": 120000,
  "hiring_urgency": "urgent",
  "posting_config": {
    "platforms": ["linkedin", "discord"],
    "platform_settings": {
      "linkedin": {
        "tone": "professional",
        "include_salary": true,
        "schedule": "immediate"
      },
      "discord": {
        "tone": "casual",
        "include_salary": false,
        "schedule": "immediate"
      }
    }
  }
}
```

**Success Response — 201 Created**
```json
{
  "status": "success",
  "request_id": "hr_req_7f3a2b",
  "job_id": "job_9c4d1e",
  "ai_status": "content_generation_started",
  "distribution_status": {
    "linkedin": "queued",
    "discord": "queued"
  },
  "created_at": "2026-05-21T10:30:00Z"
}
```

**Error Responses**
```json
// 400 — Validation failure
{
  "status": "error",
  "code": "INVALID_EXPERIENCE_RANGE",
  "message": "experience_min cannot exceed experience_max"
}

// 422 — Missing required fields
{
  "status": "error",
  "code": "MISSING_REQUIRED_FIELDS",
  "fields": ["role_title", "required_skills"]
}
```

### GET /hiring-request/{request_id}
Returns current status of a hiring request including distribution status per platform.

### PATCH /hiring-request/{request_id}/status
Updates hiring request lifecycle state (pause, close, reactivate).

---

## 6. Hiring Request Lifecycle (State Machine)

```
DRAFT ──► ACTIVE ──► PAUSED ──► ACTIVE
                │
                ▼
             CLOSED ──► ARCHIVED
```

| State | Description |
|-------|-------------|
| DRAFT | Created, not yet distributed |
| ACTIVE | Job posts live on selected platforms |
| PAUSED | Temporarily stopped (no new applicants accepted) |
| CLOSED | Position filled or cancelled |
| ARCHIVED | Stored for reference and future analytics |

---

## 7. AI Job Intelligence Service

This service runs after a hiring request is saved. It performs two jobs:

### 7.1 Job Description Optimization
Takes the raw HR-written job description and improves:
- Clarity and professional tone
- Inclusive language (removes unintentional gender/age bias)
- Technical precision (standardizes skill names)
- Readability score improvement

### 7.2 Platform-Specific Content Generation
Generates a distinct post variant for each selected platform:

**LinkedIn variant** — Professional, structured, 300–500 words, includes company context, role responsibilities, required skills, and application CTA.

**Discord variant** — Casual, community-friendly, 100–200 words, conversational tone, emoji-friendly format, quick skills summary.

**Twitter/X variant** — Ultra-compact, 240 characters max, punchy hook + key skill tags + link.

The AI service uses **Groq API (LLaMA/Mixtral)** for content generation with role-specific system prompts per platform.

---

## 8. n8n Distribution Integration Contract

After AI content generation is complete, the backend fires a webhook to n8n.

### Outbound Webhook Payload (Backend → n8n)
```json
{
  "job_id": "job_9c4d1e",
  "request_id": "hr_req_7f3a2b",
  "platforms": {
    "linkedin": {
      "content": "We're hiring a Senior AI Engineer...",
      "schedule": "immediate",
      "include_salary": true
    },
    "discord": {
      "content": "Hey everyone! We're looking for an AI Engineer...",
      "channel_id": "...",
      "schedule": "immediate"
    }
  },
  "callback_url": "https://api.hireo.com/distribution/callback"
}
```

### n8n Callback Payload (n8n → Backend)
```json
{
  "job_id": "job_9c4d1e",
  "results": {
    "linkedin": {
      "status": "success",
      "post_url": "https://linkedin.com/jobs/...",
      "posted_at": "2026-05-21T10:31:00Z"
    },
    "discord": {
      "status": "success",
      "message_id": "...",
      "posted_at": "2026-05-21T10:31:05Z"
    }
  }
}
```

### Failure Handling
| Failure Type | System Behavior |
|-------------|-----------------|
| Platform API down | Retry 3 times with exponential backoff |
| Token expired | Alert HR dashboard, request re-authentication |
| Rate limit hit | Queue for next available window |
| Permanent failure | Mark platform as failed, notify HR user, allow manual retry |

---

## 9. Database Schema

### hiring_requests table (PostgreSQL)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| company_id | UUID | Foreign key → companies table |
| role_title | VARCHAR(255) | |
| department | VARCHAR(100) | |
| experience_min | INTEGER | |
| experience_max | INTEGER | |
| required_skills | JSONB | Array of skill strings |
| preferred_skills | JSONB | Array of skill strings |
| raw_job_description | TEXT | Original HR input |
| optimized_job_description | TEXT | AI-improved version |
| employment_type | ENUM | full_time, part_time, contract, internship |
| work_mode | ENUM | remote, on_site, hybrid |
| location | VARCHAR(255) | Nullable |
| salary_min | INTEGER | Nullable |
| salary_max | INTEGER | Nullable |
| hiring_urgency | ENUM | normal, urgent, critical |
| status | ENUM | draft, active, paused, closed, archived |
| posting_config | JSONB | Platform selections and settings |
| created_at | TIMESTAMP | |
| updated_at | TIMESTAMP | |

### job_distributions table (PostgreSQL)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| job_id | UUID | Foreign key → hiring_requests |
| platform | VARCHAR(50) | linkedin, discord, twitter |
| generated_content | TEXT | AI-generated post for this platform |
| status | ENUM | queued, posted, failed, scheduled |
| post_url | VARCHAR(500) | URL after successful posting |
| scheduled_at | TIMESTAMP | Nullable |
| posted_at | TIMESTAMP | Nullable |
| failure_reason | TEXT | Nullable |

---

## 10. Project Structure

```
backend/
├── app/
│   ├── main.py                          # FastAPI app entry point
│   ├── api/
│   │   ├── hiring_request.py            # Hiring request routes
│   │   └── distribution.py             # Distribution callback routes
│   ├── schemas/
│   │   ├── hiring_request.py            # Pydantic input/output schemas
│   │   └── distribution.py             # Distribution payload schemas
│   ├── models/
│   │   ├── hiring_request.py            # SQLAlchemy ORM models
│   │   └── job_distribution.py         # Distribution tracking model
│   ├── services/
│   │   ├── request_service.py           # Hiring request CRUD
│   │   ├── validation_service.py        # Input validation logic
│   │   ├── ai_job_service.py            # AI content generation
│   │   ├── distribution_service.py      # n8n webhook trigger
│   │   └── callback_service.py         # Handle n8n results
│   ├── db/
│   │   ├── database.py                  # DB connection setup
│   │   └── base.py                      # Base model
│   └── core/
│       └── config.py                    # Environment config

frontend/
├── pages/
│   ├── dashboard/
│   │   └── create-job.tsx              # Job creation form
│   └── jobs/
│       └── [id].tsx                    # Job status and distribution view
├── components/
│   ├── JobForm/                        # Form components
│   └── PlatformSelector/              # Platform selection UI
```

---

## 11. Implementation Guidance

### Key Engineering Decisions

**Why FastAPI?** — Async support is essential for firing webhooks and waiting on AI generation without blocking. FastAPI + Uvicorn handles this cleanly.

**Why n8n for distribution?** — Building direct LinkedIn/Discord/Twitter API integrations in the backend is scope-heavy and fragile. n8n handles OAuth, retries, and routing as a managed layer. The backend only needs to fire one webhook.

**Why generate platform content in Layer 1 (not Layer 2)?** — Content generation is a job posting concern, not a candidate evaluation concern. Keeping it in Layer 1 respects layer separation and allows Layer 2 to focus purely on candidate intelligence.

**Why separate `raw_job_description` from `optimized_job_description`?** — Always preserve the original HR input. The optimized version is AI-generated and could be wrong. HR users must be able to see and revert to their original.

### Critical Implementation Notes
- All LLM calls must be async and non-blocking
- Platform content generation should run as a background task after the hiring request is saved (don't make HR wait for AI generation before getting a success response)
- Store generated content per platform in `job_distributions` — never regenerate on retry
- Validate `experience_min <= experience_max` before any database write
- The `posting_config.platforms` array drives all downstream behavior — validate it strictly against the supported platform enum

---

## 12. Open Questions & Future Extensions

| Item | Status | Notes |
|------|--------|-------|
| Company profile system (org with users + roles) | Planned | Needed before multi-user HR teams |
| Optimal posting time recommendation | Post-MVP | ML model based on platform engagement data |
| AI-generated job post images | Post-MVP | Platform-specific visual assets |
| Candidate application form auto-generation | Post-MVP | Dynamic form from job requirements |
| Analytics dashboard per job post | Post-MVP | Views, clicks, applications per platform |
