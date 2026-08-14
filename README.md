# Hireo — AI-Powered Hiring Intelligence Platform

> *"Build a scalable autonomous hiring intelligence system that understands jobs, evaluates human skills deeply, and helps organizations make faster, smarter, and fairer hiring decisions — while keeping humans in control."*

---

## Table of Contents

- [Overview](#overview)
- [The Problem](#the-problem)
- [System Design (SDD)](#system-design-sdd)
  - [Architecture Overview](#architecture-overview)
  - [5-Layer Intelligent Pipeline](#5-layer-intelligent-pipeline)
  - [Multi-Agent System](#multi-agent-system)
  - [Data Flow](#data-flow)
  - [Database Design](#database-design)
  - [API Design](#api-design)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Prerequisites](#prerequisites)
  - [Environment Setup](#environment-setup)
  - [Running the Stack](#running-the-stack)
- [Core Features](#core-features)
- [Roadmap](#roadmap)
- [Contributing](#contributing)

---

## Overview

Hireo is a **full-stack, multi-agent hiring intelligence platform** built to eliminate the inefficiencies of traditional recruitment. It replaces manual, keyword-based hiring pipelines with a layered intelligent architecture that:

- Understands job requirements **semantically**, not syntactically
- Evaluates candidates through AI-powered **resume parsing, GitHub analysis, and adaptive assessments**
- Keeps **humans in control** — AI recommends, humans decide
- Automates job distribution to **LinkedIn, Discord, and other platforms** via n8n workflows
- Produces **explainable, auditable** hiring decisions

---

## The Problem

| Problem | Impact |
|---------|--------|
| Resume overload | HR teams cannot consistently evaluate hundreds of applications |
| Keyword-matching ATS | Qualified candidates rejected for missing buzzwords, not missing skills |
| Weak technical evaluation | Generic MCQs measure recall, not real-world capability |
| Invisible bias | Unconscious screening preferences unrelated to job performance |
| Disconnected workflows | Email, spreadsheets, and manual scheduling waste recruiter time |

---

## System Design (SDD)

This project was developed using a **System Design Document (SDD)** approach. Before writing a single line of code, the full architecture was designed, documented, and validated — covering data flow, API contracts, database schemas, agent pipelines, and layer separation. The specs live in [`.kiro/.specs/`](.kiro/.specs/).

### Architecture Overview

```
┌──────────────────────────────────────────────────────────┐
│                    HR User / Recruiter                   │
│              React + TanStack Start Frontend             │
└─────────────────────────┬────────────────────────────────┘
                          │ HTTP / SSE
                          ▼
┌──────────────────────────────────────────────────────────┐
│                  FastAPI Backend (Layer Router)          │
│  /hiring-request  /candidate  /exam  /decision  /auth   │
└──────┬──────────────┬──────────────┬──────────┬─────────┘
       │              │              │          │
       ▼              ▼              ▼          ▼
  ┌─────────┐   ┌──────────┐  ┌──────────┐ ┌──────────┐
  │ Layer 1 │   │ Layer 2  │  │ Layer 3  │ │ Layer 4  │
  │  Input  │   │ Matching │  │  Exam    │ │ Decision │
  │  & Dist │   │ & Rank   │  │  Engine  │ │  Layer   │
  └────┬────┘   └────┬─────┘  └────┬─────┘ └──────────┘
       │              │              │
       ▼              ▼              ▼
  ┌─────────┐   ┌──────────┐  ┌──────────────────────┐
  │   n8n   │   │ LangGraph│  │     LangGraph        │
  │Webhooks │   │Candidate │  │   Exam Pipeline      │
  │ (dist.) │   │ Pipeline │  │(Blueprint→Questions) │
  └─────────┘   └──────────┘  └──────────────────────┘
       │
       ▼
  LinkedIn / Discord / Twitter
```

### 5-Layer Intelligent Pipeline

Hireo is structured as five distinct, independently deployable layers:

#### Layer 1 — Recruitment Input & Distribution
The entry point. Transforms raw HR hiring intent into a structured job profile and distributes it to platforms.

- HR fills a hiring request form (role, skills, experience, work mode)
- AI generates platform-specific post variants (LinkedIn, Discord, Twitter)
- n8n webhooks handle actual platform API calls
- Job lifecycle is tracked: `DRAFT → ACTIVE → PAUSED → CLOSED → ARCHIVED`

#### Layer 2 — Hiring Intelligence & Matching
Evaluates incoming candidates against the job profile.

- **Resume Parser** — extracts structured data from PDFs and DOCX files
- **GitHub Analyzer** — inspects public repos for real-world skill evidence
- **Candidate Scorer** — generates explainable match scores per required skill
- Powered by a **LangGraph pipeline**: `parse_resume → analyze_github → score_candidate`

#### Layer 3 — Role-Adaptive Examination Engine (RACEE-Core)
Replaces generic MCQ tests with role-specific, multi-level assessments.

- AI generates an **exam blueprint** tailored to the job's required skills and domain
- Questions adapt in difficulty based on candidate performance level
- **LangGraph pipeline**: `generate_blueprint → generate_questions`
- Supports multiple levels; levels unlock progressively

#### Layer 4 — Human-in-the-Loop Decision Layer
HR retains final authority over all hiring decisions.

- HR reviews AI-generated scores, rankings, and exam results
- Can approve, reject, or override any AI recommendation
- Every decision is logged as an **immutable audit record**
- Explainable AI — every score has a traceable reason

#### Layer 5 — Post-Hiring Feedback & Self-Improvement *(Planned)*
The system learns from real-world hiring outcomes to improve future accuracy.

---

### Multi-Agent System

Agents are orchestrated with **LangGraph** — a graph-based framework for multi-step AI workflows. Each agent owns a single responsibility:

| Agent | Pipeline | Responsibility |
|-------|----------|---------------|
| Resume Parser | Candidate | Extracts structured data from uploaded resumes |
| GitHub Analyzer | Candidate | Scores real-world code quality and skill evidence |
| Candidate Scorer | Candidate | Produces a final explainable match score |
| Blueprint Generator | Exam | Creates a role-specific exam structure |
| Question Generator | Exam | Generates adaptive questions per difficulty level |
| JD Optimizer | Job | Rewrites job descriptions for clarity and inclusivity |
| Platform Content | Job | Generates platform-tailored post variants |

```
Candidate Pipeline (LangGraph)
┌─────────────────┐     ┌──────────────────┐     ┌───────────────────┐
│  resume_parser  │────▶│  github_analyzer │────▶│ candidate_scorer  │──▶ END
└─────────────────┘     └──────────────────┘     └───────────────────┘

Exam Pipeline (LangGraph)
┌──────────────────────┐     ┌───────────────────────┐
│  generate_blueprint  │────▶│  generate_questions   │──▶ END
└──────────────────────┘     └───────────────────────┘
```

---

### Data Flow

```
1. HR creates hiring request
        │
        ▼
2. FastAPI validates & saves to PostgreSQL
        │
        ▼
3. AI Job Service generates platform content (background task)
        │
        ▼
4. n8n webhook distributes to platforms
        │
        ▼
5. Candidates apply → resumes uploaded
        │
        ▼
6. LangGraph Candidate Pipeline runs per candidate
   (resume parse → GitHub scan → scoring)
        │
        ▼
7. Candidate ranked and stored with explainable score
        │
        ▼
8. Top candidates invited to adaptive exam
        │
        ▼
9. LangGraph Exam Pipeline generates role-specific questions
        │
        ▼
10. Candidate completes exam; results stored
        │
        ▼
11. HR reviews scores + exam results in dashboard
        │
        ▼
12. HR makes final decision (approve / reject / hold)
        │
        ▼
13. Decision logged to immutable audit trail
```

---

### Database Design

Hireo uses a polyglot persistence strategy:

| Store | Role |
|-------|------|
| **PostgreSQL** (Neon) | Primary relational store — jobs, candidates, exams, decisions, users |
| **MongoDB** | Unstructured document store — raw resumes, portfolio data |
| **Redis** | Caching, SSE event bus, token management |

Key PostgreSQL tables:

```
users              — HR users and recruiters (RBAC roles)
hiring_requests    — Job postings with lifecycle state
job_distributions  — Per-platform distribution status and post URLs
candidates         — Candidate profiles linked to a hiring request
candidate_scores   — AI-generated match scores with skill-level breakdowns
exams              — Exam instances per candidate/job
exam_questions     — Generated questions per exam level
exam_responses     — Candidate answers
decisions          — Final HR decisions with audit metadata
activity_logs      — Immutable event stream for the activity feed
```

---

### API Design

The API follows REST conventions with FastAPI. All routes are prefixed and grouped by domain:

| Prefix | Description |
|--------|-------------|
| `/auth` | Register, login, token refresh |
| `/hiring-request` | Create, update, list, and manage job postings |
| `/candidate` | Submit, score, and review candidate profiles |
| `/exam` | Generate blueprints, serve questions, submit answers |
| `/decision` | HR approve/reject/override with audit logging |
| `/activity/feed` | Real-time activity event feed (Redis-cached) |
| `/sse` | Server-Sent Events for live dashboard updates |

Interactive API docs: `http://localhost:8000/docs`

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| **Frontend** | React 19, TanStack Start, TanStack Router, Tailwind CSS v4, Framer Motion, Radix UI, shadcn/ui |
| **Backend** | Python 3.x, FastAPI, Uvicorn, Pydantic v2, SQLAlchemy 2 |
| **AI / Agents** | LangGraph, LangChain, Groq API (LLaMA/Mixtral), Hugging Face |
| **Databases** | PostgreSQL (Neon), MongoDB, Redis |
| **Automation** | n8n (self-hosted via Docker) |
| **Media** | Cloudinary (resume/image uploads) |
| **Auth** | JWT (python-jose), bcrypt |
| **Infrastructure** | Docker (Redis + n8n), Bun (frontend package manager) |

---

## Project Structure

```
hireo/
├── backend/                    # FastAPI application
│   ├── app.py                  # App entry point, router registration
│   ├── routes/                 # Route handlers per domain
│   │   ├── auth.py
│   │   ├── hiring_request.py
│   │   ├── candidate.py
│   │   ├── exam.py
│   │   ├── decision.py
│   │   └── sse.py
│   ├── service/                # Business logic layer
│   │   ├── hiring_request_service.py
│   │   ├── candidate_service.py
│   │   ├── exam_service.py
│   │   ├── decision_service.py
│   │   ├── distribution_service.py
│   │   └── activity_service.py
│   ├── schema/                 # Pydantic request/response models
│   ├── db/                     # SQLAlchemy models and DB session
│   │   ├── models.py
│   │   └── database.py
│   └── utils/                  # JWT, Redis client, settings
│
├── agent/                      # LangGraph multi-agent system
│   ├── graph/                  # Compiled LangGraph pipelines
│   │   ├── candidate_pipeline.py
│   │   ├── exam_pipeline.py
│   │   └── job_pipeline.py
│   ├── nodes/                  # Individual agent node functions
│   │   ├── resume_parser.py
│   │   ├── github_analyzer.py
│   │   ├── candidate_scorer.py
│   │   ├── question_generator.py
│   │   ├── jd_optimizer.py
│   │   └── platform_content.py
│   └── prompts/                # LLM prompt templates
│       └── job_prompts.py
│
├── hire-smarter/               # React frontend (TanStack Start)
│   ├── src/
│   │   ├── routes/             # File-based routing (TanStack Router)
│   │   ├── components/         # UI component library (shadcn/ui + custom)
│   │   ├── hooks/              # Custom React hooks
│   │   └── lib/                # Utilities and API client
│   ├── vite.config.ts
│   └── package.json
│
├── .env.example                # Required environment variables template
├── requirements.txt            # Python dependencies
├── run-commands.md             # Local development reference
└── README.md
```

---

## Getting Started

### Prerequisites

| Tool | Version | Purpose |
|------|---------|---------|
| Python | 3.9+ | Backend runtime |
| Bun | Latest | Frontend package manager |
| Docker | Latest | Redis + n8n containers |
| PostgreSQL | Any (or Neon cloud) | Primary database |

### Environment Setup

1. Clone the repository:
   ```bash
   git clone https://github.com/your-username/hireo.git
   cd hireo
   ```

2. Copy the environment template and fill in your values:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your API keys — see [`.env.example`](.env.example) for all required variables.

3. Install Python dependencies:
   ```bash
   pip install -r requirements.txt
   ```

4. Install frontend dependencies:
   ```bash
   cd hire-smarter
   bun install
   ```

### Running the Stack

You need **3 terminals** running simultaneously:

**Terminal 1 — Docker services (Redis + n8n)**
```bash
docker start redis-server && docker start n8n

# First time only:
# docker run -d --name redis-server -p 6379:6379 redis:7-alpine
# docker run -d --name n8n -p 5678:5678 n8nio/n8n
```

**Terminal 2 — FastAPI backend**
```bash
# From project root
uvicorn backend.app:app --host 0.0.0.0 --port 8000 --reload
```

**Terminal 3 — React frontend**
```bash
cd hire-smarter
bun run dev
```

| Service | URL |
|---------|-----|
| Frontend | http://localhost:3000 |
| Backend API | http://localhost:8000 |
| API Docs (Swagger) | http://localhost:8000/docs |
| n8n Workflows | http://localhost:5678 |
| Redis | localhost:6379 |

> **Note for n8n:** Use your machine's LAN IP (e.g. `http://192.168.1.x:8000`) in n8n workflow nodes instead of `localhost`, since n8n runs inside Docker.

---

## Core Features

- **AI Job Description Generation** — HR writes a rough brief; AI produces optimized, inclusive JDs and platform-specific posts
- **Automated Multi-Platform Distribution** — One click sends job posts to LinkedIn, Discord, and Twitter via n8n
- **LangGraph Candidate Pipeline** — Resume parsing + GitHub analysis + explainable skill scoring in a single pipeline run
- **Role-Adaptive Examinations** — Exams are generated from scratch per role; difficulty adapts to candidate performance
- **Human-in-the-Loop Decisions** — Every AI recommendation requires HR approval before action
- **Immutable Audit Logs** — Every decision is permanently recorded with reason and reviewer
- **Real-Time Activity Feed** — SSE-powered live updates to the HR dashboard
- **JWT Auth with RBAC** — Role-based access control for HR users, admins, and candidates

---

## Roadmap

| Phase | Status | Focus |
|-------|--------|-------|
| Phase 1 — MVP | ✅ In Progress | Layer 1 + Layer 2 core + HR dashboard |
| Phase 2 — Exam Engine | 🔄 In Progress | Layer 3 adaptive assessments |
| Phase 3 — Decision Governance | 📋 Planned | Layer 4 full audit and override system |
| Phase 4 — Intelligence Loop | 📋 Planned | Layer 5 — learning from real outcomes |
| Phase 5 — Scale & Optimize | 📋 Planned | Bias monitoring, Kubernetes, analytics |

---

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature-name`
3. Commit your changes: `git commit -m "feat: add your feature"`
4. Push to the branch: `git push -u origin feature/your-feature-name`
5. Open a Pull Request

Please follow the existing code style. Backend uses Python with type hints throughout; frontend uses TypeScript strict mode.

---

## License

MIT
