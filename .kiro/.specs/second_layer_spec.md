# Layer 2 — Hiring Intelligence & Matching Layer (HIML)
**Version:** 2.0
**Status:** Design Complete — Implementation Ready
**Layer Role:** Candidate analysis, scoring, and intelligent job matching

---

## 1. Layer Purpose

Layer 2 is the **analytical brain of Hireo**. It takes two inputs — the structured job profile from Layer 1 and raw candidate applications — and produces one output: a ranked, explainable shortlist of candidates with detailed intelligence profiles.

This layer does not guess. Every score it produces is traceable to specific features extracted from the candidate's actual data.

---

## 2. System Boundaries

### This Layer IS Responsible For
- Ingesting candidate applications (resume, GitHub URL, portfolio links)
- Parsing and structuring unstructured resume data
- Analyzing GitHub activity and project quality
- Extracting and understanding skills semantically
- Scoring candidates across multiple weighted dimensions
- Generating ranked shortlists with explainable reasoning
- Detecting inflated or misrepresented experience
- Producing a candidate intelligence profile for Layer 3 consumption

### This Layer is NOT Responsible For
- Generating job posts or distributing them (Layer 1)
- Running assessments or examinations (Layer 3)
- Human review or approval (Layer 4)
- Learning from post-hiring outcomes (Layer 5)
- Making final hiring decisions

---

## 3. High-Level Architecture

```
[Candidate Application]
  ├── Resume (PDF / DOCX)
  ├── GitHub URL
  └── Portfolio / Links

          │
          ▼
┌─────────────────────────────────────┐
│  A. APPLICATION INTAKE SYSTEM       │
│  Validates and packages raw input   │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  B. CANDIDATE DATA EXTRACTION       │
│  ├── Resume Parsing Engine          │
│  ├── GitHub Analysis Engine         │
│  └── Portfolio Analyzer             │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  C. FEATURE ENGINEERING LAYER       │
│  Transforms raw data into           │
│  measurable scoring signals         │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  D. DEEP ANALYSIS ENGINE            │
│  LLM-powered semantic reasoning +   │
│  experience validation              │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  E. SCORING & MATCHING ENGINE       │
│  Weighted scoring model +           │
│  semantic similarity matching       │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  F. CANDIDATE INTELLIGENCE PROFILE  │
│  Final output passed to Layer 3     │
└─────────────────────────────────────┘
```

---

## 4. Sub-System Specifications

---

### 4.1 Application Intake System

**Purpose:** Receive and validate incoming candidate applications.

**Input Contract**
```json
{
  "job_id": "job_9c4d1e",
  "candidate": {
    "name": "Alex Johnson",
    "email": "alex@example.com",
    "phone": "+1-555-0100",
    "resume_file": "<base64_or_file_reference>",
    "resume_format": "pdf",
    "github_url": "https://github.com/alexjohnson",
    "portfolio_url": "https://alexjohnson.dev",
    "linkedin_url": "https://linkedin.com/in/alexjohnson",
    "cover_note": "I'm excited to apply because..."
  }
}
```

**Validation Rules**
- Resume file must be PDF or DOCX, max 5MB
- At least one of: resume_file OR github_url required
- Email format validation
- Job ID must reference an active hiring request

**Output:** Raw candidate data packet stored and passed downstream.

---

### 4.2 Resume Parsing Engine (LLM-Assisted)

**Purpose:** Convert unstructured resume text into structured, machine-readable candidate data.

**How It Works:**
1. Resume PDF/DOCX is converted to plain text
2. Text is passed to LLM with a structured extraction prompt
3. LLM returns normalized JSON with extracted fields
4. Rule-based post-processing validates and cleans the output

**Extracted Fields**
```json
{
  "personal": {
    "name": "Alex Johnson",
    "email": "alex@example.com",
    "location": "San Francisco, CA"
  },
  "skills": {
    "technical": ["Python", "FastAPI", "PostgreSQL", "Docker"],
    "soft": ["team leadership", "technical writing"]
  },
  "experience": [
    {
      "company": "TechCorp Inc",
      "role": "Backend Engineer",
      "duration_months": 24,
      "description": "Built REST APIs serving 2M daily requests...",
      "technologies": ["Python", "FastAPI", "Redis"]
    }
  ],
  "education": [
    {
      "institution": "State University",
      "degree": "B.Sc Computer Science",
      "graduation_year": 2021
    }
  ],
  "projects": [
    {
      "name": "OpenSearch Clone",
      "description": "Built a semantic search engine using FAISS and Sentence Transformers",
      "technologies": ["Python", "FAISS", "Hugging Face"],
      "url": "https://github.com/..."
    }
  ],
  "certifications": ["AWS Solutions Architect Associate"],
  "total_experience_years": 3.5
}
```

**Design Note:** The LLM extracts meaning, not just keywords. A bullet point saying "led a team of 5 engineers to ship payment infrastructure processing $10M/month" is understood as: leadership experience + backend/payments domain + production-scale systems experience.

---

### 4.3 GitHub Analysis Engine

**Purpose:** Evaluate real coding activity and project quality from the candidate's GitHub profile.

**Data Sources:** GitHub REST API (public repos, events, commits)

**Extracted Signals**

| Signal | How It's Measured |
|--------|-------------------|
| repo_count | Total public repositories |
| active_repos | Repos with commits in last 12 months |
| primary_languages | Top 3 languages by lines of code |
| commit_frequency | Average commits per week (rolling 6 months) |
| project_completeness | Repos with README + description + topics |
| collaboration_signals | PRs made to external repos, issues opened |
| code_quality_signals | Repos with tests, CI config, structured folders |
| domain_relevance | Language/tech overlap with job requirements |

**Computed Score:** `github_activity_score` (0–100)

**Design Note:** A candidate with 3 high-quality, well-documented repos is scored higher than one with 50 empty placeholder repos. Quantity is not quality.

---

### 4.4 Portfolio & Link Analyzer

**Purpose:** Evaluate deployed projects, personal sites, and external work samples.

**Analysis Dimensions**
- Is the site/project actually deployed and live?
- Does it demonstrate technical depth (not just a landing page)?
- Does it align with the job domain?
- Documentation quality (README, case studies, write-ups)
- UI/UX quality signals (for design/frontend roles)

**Output:** `portfolio_quality_score` (0–100) + short LLM-generated summary of strongest portfolio items.

---

### 4.5 Feature Engineering Layer

**Purpose:** Transform all raw extracted data into normalized, comparable scoring signals.

| Feature | Description | Range |
|---------|-------------|-------|
| skill_match_score | % of required skills present + semantic relatives | 0–100 |
| experience_depth_score | Years × domain relevance × role seniority alignment | 0–100 |
| project_quality_score | Complexity + relevance + real-world deployment | 0–100 |
| github_activity_score | Activity consistency + code quality + domain fit | 0–100 |
| portfolio_quality_score | Deployed work + documentation + domain relevance | 0–100 |
| education_relevance_score | Degree alignment with role requirements | 0–100 |
| communication_score | Resume clarity, articulation quality, writing structure | 0–100 |
| domain_alignment_score | How closely candidate's background matches the job domain | 0–100 |

**Semantic Skill Matching:** Skills are matched using Sentence Transformer embeddings, not keyword equality. "PyTorch" and "Deep Learning Frameworks" are understood as related. "TensorFlow" partially satisfies "ML Engineering" experience. This is the core differentiator over traditional ATS.

---

### 4.6 Deep Analysis Engine

**Purpose:** LLM-powered layer that goes beyond feature scores to reason about candidate quality holistically.

**What It Does**

**Experience Validation** — Cross-references claimed experience against supporting evidence (GitHub dates, project descriptions, employer history). Flags candidates where claimed years don't align with observable activity.

**Skill Depth Assessment** — Distinguishes between "listed Python" and "demonstrated Python in production systems." A candidate listing 20 skills with no project evidence scores lower than one listing 5 skills with clear project proof.

**Growth Trajectory Analysis** — Is the candidate consistently leveling up? Going from junior → mid → senior roles in reasonable timeframes is a positive signal.

**Red Flag Detection** — Unexplained gaps, role titles that don't match responsibilities described, or skills listed without any supporting context.

**Output:** LLM-generated candidate analysis summary + confidence score per detected signal.

---

### 4.7 Scoring System

**Weighted Scoring Model**

```
Final Score =
  (0.30 × skill_match_score)
+ (0.20 × experience_depth_score)
+ (0.20 × project_quality_score)
+ (0.15 × github_activity_score)
+ (0.10 × domain_alignment_score)
+ (0.05 × communication_score)
```

**Important Design Note:** Weights are role-configurable. A Senior AI Research role increases `project_quality_score` weight to 0.30. A junior support role reduces `github_activity_score` weight and increases `communication_score`. The scoring model adapts to role type.

**Decision Thresholds (Default)**

| Score Range | Decision |
|-------------|----------|
| 80–100 | SHORTLIST — strong candidate |
| 60–79 | REVIEW — worth human consideration |
| 40–59 | BORDERLINE — proceed only if pool is small |
| 0–39 | REJECT — does not meet minimum requirements |

---

### 4.8 Candidate Intelligence Profile (Layer Output)

This is the final output of Layer 2, passed to Layer 3 (Assessment Engine) and Layer 4 (HR Dashboard).

```json
{
  "candidate_id": "cand_8a2f91",
  "job_id": "job_9c4d1e",
  "personal": {
    "name": "Alex Johnson",
    "email": "alex@example.com"
  },
  "scores": {
    "final_score": 82,
    "skill_match_score": 88,
    "experience_depth_score": 79,
    "project_quality_score": 85,
    "github_activity_score": 76,
    "domain_alignment_score": 90,
    "communication_score": 72
  },
  "decision": "shortlist",
  "skills_matched": ["Python", "FastAPI", "Docker", "PostgreSQL"],
  "skills_missing": ["Kubernetes", "Redis"],
  "skills_semantic_matches": ["LangChain identified as related to LLM experience"],
  "experience_summary": "3.5 years backend engineering, primarily Python/FastAPI, production systems at scale",
  "project_highlights": ["Semantic search engine using FAISS", "REST API with 2M daily requests"],
  "red_flags": [],
  "strengths": ["Strong project evidence", "Domain-aligned experience", "Active GitHub contributor"],
  "weaknesses": ["No Kubernetes experience", "Communication score below average"],
  "ai_reasoning": "Candidate demonstrates solid practical experience aligned with role requirements. GitHub activity confirms claimed Python depth. Minor gap in orchestration tooling (Kubernetes) which is listed as preferred, not required.",
  "confidence": 0.87,
  "processed_at": "2026-05-21T10:45:00Z"
}
```

---

## 5. Technology Stack for This Layer

| Component | Technology | Reason |
|-----------|------------|--------|
| Resume text extraction | PyMuPDF / python-docx | Fast, reliable PDF/DOCX parsing |
| LLM reasoning | Groq API (LLaMA 3) | Fast inference, cost-effective |
| Semantic embeddings | Sentence Transformers (all-MiniLM-L6-v2) | Strong semantic similarity for skill matching |
| Vector search | ChromaDB (MVP) / Pinecone (production) | Candidate-job similarity at scale |
| GitHub data | GitHub REST API | Public repo and activity data |
| Scoring engine | Python (deterministic rules) | Predictable, auditable, not LLM-dependent |
| Storage | PostgreSQL + MongoDB | Structured scores + raw candidate documents |
| Caching | Redis | Ranking speed, repeated lookups |

---

## 6. System Behavior Rules

- **LLM provides reasoning — Python provides scores.** Final scores are deterministic and rule-based. The LLM explains and reasons; it does not compute numbers.
- **Every score must be traceable.** No black-box outputs. Each feature score links to specific extracted data points.
- **Semantic matching is additive, not replacement.** Exact skill matches score higher than semantic matches. The system doesn't pretend "Python" and "JavaScript" are equivalent just because they're both programming languages.
- **Red flags are surfaced, not hidden.** If the system detects potential experience inflation or data gaps, these are always shown to HR — never silently ignored.

---

## 7. Database Schema Additions (Layer 2)

### candidate_profiles table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| job_id | UUID | FK → hiring_requests |
| name | VARCHAR | |
| email | VARCHAR | Unique per job application |
| resume_raw_text | TEXT | Extracted resume text |
| parsed_resume | JSONB | Structured extracted data |
| github_url | VARCHAR | Nullable |
| portfolio_url | VARCHAR | Nullable |
| status | ENUM | received, processing, scored, shortlisted, rejected |
| submitted_at | TIMESTAMP | |

### candidate_scores table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| candidate_id | UUID | FK → candidate_profiles |
| job_id | UUID | FK → hiring_requests |
| final_score | DECIMAL | 0.00–100.00 |
| skill_match_score | DECIMAL | |
| experience_depth_score | DECIMAL | |
| project_quality_score | DECIMAL | |
| github_activity_score | DECIMAL | |
| domain_alignment_score | DECIMAL | |
| communication_score | DECIMAL | |
| decision | ENUM | shortlist, review, borderline, reject |
| ai_reasoning | TEXT | LLM-generated explanation |
| confidence | DECIMAL | 0.00–1.00 |
| score_weights_used | JSONB | Which weight config was applied |
| scored_at | TIMESTAMP | |

---

## 8. Open Questions & Future Extensions

| Item | Status | Notes |
|------|--------|-------|
| Role-adaptive weight configuration UI | Planned | HR can adjust weights per job type |
| Candidate deduplication | Post-MVP | Same candidate applying to multiple roles |
| Cover letter analysis | Post-MVP | Additional communication signal |
| Video intro analysis | Future | Behavioral and communication signals |
| LinkedIn profile scraping | Future | Requires compliance and OAuth handling |
