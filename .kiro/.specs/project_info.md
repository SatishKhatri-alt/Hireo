# Hireo — Master Project Specification
**Version:** 2.0
**Status:** Architecture & Design Phase
**Last Updated:** 2026


---

## 1. Executive Summary

Hireo is an **AI-Powered Autonomous Hiring Intelligence Platform** designed to eliminate the inefficiencies of traditional recruitment systems. It replaces manual, keyword-based hiring pipelines with a multi-layer intelligent architecture that understands jobs semantically, evaluates candidates deeply, and supports human recruiters with explainable AI-driven insights.

Hireo is not simply a resume filter. It is a full-spectrum hiring intelligence ecosystem — from job creation to post-hiring performance feedback — built for startups, enterprises, educational institutions, and recruitment agencies.

---

## 2. Vision

> "Build a scalable autonomous hiring intelligence system that understands jobs, evaluates human skills deeply, and helps organizations make faster, smarter, and fairer hiring decisions — while keeping humans in control."

---

## 3. The Problem Hireo Solves

### 3.1 Resume Overload
Modern companies receive hundreds to thousands of applications per role. HR teams physically cannot evaluate each resume with consistency. The result is qualified candidates being ignored, fatigue-driven errors, and inflated hiring timelines.

### 3.2 Broken Keyword Matching
Traditional ATS systems filter resumes by exact keyword presence. A candidate with deep PyTorch and computer vision experience gets rejected from a "Machine Learning Engineer" role because they didn't write "ML" in their resume. This is a fundamental semantic intelligence failure.

### 3.3 Weak Technical Evaluation
Generic MCQ tests and non-adaptive assessments fail to measure real-world skill depth. They measure recall, not capability. Hireo replaces this with role-adaptive, multi-level evaluation that scales in difficulty based on the candidate's performance.

### 3.4 Invisible Bias
Human screening introduces unconscious bias — demographic, educational, and stylistic preferences that have nothing to do with job performance. Hireo makes scoring transparent, explainable, and auditable.

### 3.5 Disconnected Workflows
Most hiring pipelines are fragmented — email here, spreadsheet there, manual scheduling everywhere. Hireo automates the connective tissue of recruitment so recruiters can focus on decisions, not logistics.

---

## 4. The Hireo Solution

Hireo introduces a **5-Layer Intelligent Hiring Architecture** where each layer solves a specific recruitment challenge:

| Layer | Name | Core Job |
|-------|------|----------|
| Layer 1 | Recruitment Input & Distribution Layer | Collect hiring intent, generate job content, distribute to platforms |
| Layer 2 | Hiring Intelligence & Matching Layer | Parse resumes, analyze GitHub/portfolios, score and rank candidates |
| Layer 3 | Role-Adaptive Examination Engine | Evaluate candidates with role-specific, multi-level assessments |
| Layer 4 | Human-in-the-Loop Decision Layer | Human review, override, approval, and audit governance |
| Layer 5 | Post-Hiring Feedback & Self-Improvement Layer | Learn from real-world outcomes, improve future hiring accuracy |

---

## 5. System Architecture Overview

```
[HR User / Recruiter]
        │
        ▼
┌─────────────────────────────┐
│  LAYER 1                    │
│  Recruitment Input &        │
│  Distribution Layer         │
│  (FastAPI + n8n + Frontend) │
└─────────────┬───────────────┘
              │ Structured Job Profile
              ▼
┌─────────────────────────────┐
│  LAYER 2                    │
│  Hiring Intelligence &      │
│  Matching Layer             │
│  (LLM + Embeddings +        │
│   Scoring Engine)           │
└─────────────┬───────────────┘
              │ Ranked Candidate Profiles
              ▼
┌─────────────────────────────┐
│  LAYER 3                    │
│  Role-Adaptive Examination  │
│  Engine (RACEE-Core)        │
│  (AI Question Generation +  │
│   Multi-Level Evaluation)   │
└─────────────┬───────────────┘
              │ Evaluation Reports
              ▼
┌─────────────────────────────┐
│  LAYER 4                    │
│  Human-in-the-Loop          │
│  Decision Layer             │
│  (HR Dashboard + Audit +    │
│   Override System)          │
└─────────────┬───────────────┘
              │ Final Hiring Decisions
              ▼
┌─────────────────────────────┐
│  LAYER 5                    │
│  Post-Hiring Feedback &     │
│  Self-Improvement Layer     │
│  (Feedback Loop +           │
│   Model Retraining)         │
└─────────────────────────────┘
```

---

## 6. Core Design Principles

**Semantic over Syntactic** — Understand what skills mean, not just what words appear.

**Explainability First** — Every score, ranking, and decision must be traceable and justifiable.

**Human Final Authority** — AI recommends; humans decide. No fully autonomous hiring.

**Modular by Design** — Each layer is independently deployable and improvable.

**Bias Awareness** — Every scoring system includes fairness monitoring and correction mechanisms.

**Real-World Grounding** — The system learns from actual employee performance, not synthetic benchmarks.

---

## 7. Technology Stack

### Frontend
| Technology | Purpose |
|------------|---------|
| Next.js + React | HR dashboard, job creation UI, candidate review interface |
| Tailwind CSS | Styling system |
| Framer Motion | UI animations and transitions |

### Backend
| Technology | Purpose |
|------------|---------|
| FastAPI | Primary API layer (Python) |
| Node.js + Express | Auxiliary services where needed |
| Pydantic | Data validation and schema enforcement |
| SQLAlchemy | ORM for PostgreSQL |

### AI & Machine Learning
| Technology | Purpose |
|------------|---------|
| Groq API (LLaMA / Mixtral) | LLM reasoning, content generation, evaluation |
| Sentence Transformers | Semantic embeddings for candidate-job matching |
| Hugging Face Transformers | NLP tasks, skill extraction |
| LangGraph | Multi-agent orchestration and workflow management |

### Databases
| Technology | Purpose |
|------------|---------|
| PostgreSQL | Primary relational store (jobs, candidates, decisions) |
| MongoDB | Unstructured document store (resumes, portfolios) |
| Redis | Caching, ranking queues, session management |
| ChromaDB / FAISS | Vector search for semantic matching (MVP) |
| Pinecone | Vector search at production scale |

### Automation & Integration
| Technology | Purpose |
|------------|---------|
| n8n | Workflow automation, social media distribution, webhooks |

### Infrastructure
| Technology | Purpose |
|------------|---------|
| Docker | Containerization |
| Kubernetes | Orchestration at scale |
| AWS / GCP | Cloud deployment |

---

## 8. Multi-Agent Architecture

Hireo's intelligence is distributed across specialized AI agents, each owning a specific responsibility:

| Agent | Responsibility |
|-------|---------------|
| Job Understanding Agent | Extracts structured requirements from raw HR input |
| Resume Analysis Agent | Parses and structures candidate resumes |
| Skill Matching Agent | Compares candidate skills to job requirements semantically |
| Candidate Ranking Agent | Generates explainable ranked shortlists |
| Question Generation Agent | Creates role-specific, adaptive assessment questions |
| Evaluation Agent | Scores candidate assessment responses |
| Interview Summary Agent | Summarizes interview transcripts for HR review |
| Feedback Learning Agent | Processes post-hiring outcomes to improve system accuracy |

Agents are orchestrated using **LangGraph** for graph-based workflow control.

---

## 9. MVP Scope

### Included in MVP
- Hiring request creation dashboard (Frontend)
- AI job description generation
- Platform selection and n8n-powered social distribution
- Resume parsing and candidate ranking
- Basic adaptive assessment engine
- HR candidate review dashboard
- Human approval and override system

### Excluded from MVP (Future Phases)
- Post-hiring feedback loop (Layer 5)
- Advanced anti-cheat systems
- Voice/video interview analysis
- Emotion and behavioral analysis
- Predictive hiring analytics
- Multi-organization benchmarking

---

## 10. Development Roadmap

| Phase | Duration | Focus |
|-------|----------|-------|
| Phase 1 — MVP | 2–4 weeks | Layer 1 + Layer 2 core + HR dashboard |
| Phase 2 — Evaluation Engine | 1–2 months | Layer 3 full implementation |
| Phase 3 — Decision Governance | 1 month | Layer 4 full implementation |
| Phase 4 — Intelligence Loop | 2–3 months | Layer 5 + agent orchestration |
| Phase 5 — Scale & Optimize | Ongoing | Performance, bias monitoring, advanced analytics |

---

## 11. Security & Compliance

- JWT-based authentication with role-based access control (RBAC)
- Encrypted storage for all candidate personal data
- Immutable audit logs for all hiring decisions
- GDPR-aligned data handling (candidate data deletion on request)
- Explainable scoring — no black-box decisions in final hiring

---

## 12. Competitive Positioning

| Capability | Traditional ATS | Simple AI Recruiters | Hireo |
|------------|----------------|---------------------|-------|
| Semantic skill understanding | ✗ | Partial | ✓ |
| Role-adaptive assessments | ✗ | ✗ | ✓ |
| Explainable AI decisions | ✗ | ✗ | ✓ |
| Human oversight governance | ✓ | Partial | ✓ |
| Self-improving feedback loop | ✗ | ✗ | ✓ |
| Multi-agent architecture | ✗ | ✗ | ✓ |
| Automated social distribution | Partial | ✗ | ✓ |

---

## 13. Target Industries

- Software product companies and startups
- Enterprise HR departments
- Educational institutions and universities
- Finance and professional services firms
- Remote-first and global hiring agencies
- AI and deep tech companies
