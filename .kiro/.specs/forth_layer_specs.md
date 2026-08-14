# Layer 4 — Human-in-the-Loop Decision & Governance Layer
**Version:** 2.0
**Status:** Design Complete — Implementation Ready
**Layer Role:** Human oversight, decision validation, bias control, and audit governance

---

## 1. Layer Purpose

Layer 4 is the **trust and control layer** of Hireo. After Layers 2 and 3 produce AI-generated candidate rankings and evaluation reports, Layer 4 ensures that no hiring decision is made without structured human review, oversight, and accountability.

This layer is not an optional add-on. It is an architectural commitment to the principle that AI recommends, humans decide. Every candidate outcome — approved, rejected, or escalated — must be traceable to a human action.

---

## 2. System Boundaries

### This Layer IS Responsible For
- Presenting AI evaluation results to human reviewers in a clear, explainable format
- Managing a configurable multi-stakeholder approval workflow
- Allowing humans to override, escalate, or confirm AI recommendations
- Logging every human decision with justification
- Continuously monitoring for bias and scoring anomalies
- Maintaining a complete, immutable audit trail
- Feeding structured decision data to Layer 5 for future learning

### This Layer is NOT Responsible For
- Recomputing candidate scores (Layers 2 and 3 own that)
- Generating assessment questions (Layer 3)
- Post-hiring performance tracking (Layer 5)
- Making automated final decisions without human action

---

## 3. High-Level Architecture

```
[Layer 3 Output — Candidate Evaluation Profiles]
            │
            ▼
┌─────────────────────────────────────┐
│  A. DECISION AGGREGATOR             │
│  Collects Layer 2 + Layer 3 outputs │
│  Builds unified candidate dossier   │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  B. EXPLAINABILITY FORMATTER        │
│  Translates AI scores into          │
│  human-readable reasoning reports   │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  C. HUMAN REVIEW DASHBOARD          │
│  Structured candidate review UI     │
│  with score breakdowns, red flags,  │
│  and AI reasoning traces            │
└──────────────┬──────────────────────┘
               │
       ┌───────┼──────────────┐
       ▼       ▼              ▼
   APPROVE   REJECT       OVERRIDE
       │       │              │
       └───────┴──────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  D. APPROVAL WORKFLOW ENGINE        │
│  Configurable: single / multi-panel │
│  reviewer flows                     │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  E. BIAS & FAIRNESS MONITOR         │
│  Continuous checks on ranking       │
│  distribution and scoring patterns  │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  F. AUDIT & COMPLIANCE LOGGER       │
│  Immutable decision record          │
│  for legal and organizational use   │
└──────────────┬──────────────────────┘
               │
               ▼
┌─────────────────────────────────────┐
│  G. FEEDBACK STORE                  │
│  Structured signals sent to Layer 5 │
└─────────────────────────────────────┘
```

---

## 4. Sub-System Specifications

---

### 4.1 Decision Aggregator

**Purpose:** Collect and merge all AI outputs into a single candidate dossier for human review.

**Input:** Layer 2 Candidate Intelligence Profile + Layer 3 Unified Candidate Evaluation Profile

**Aggregated Candidate Dossier**
```json
{
  "candidate_id": "cand_8a2f91",
  "job_id": "job_9c4d1e",
  "name": "Alex Johnson",
  "email": "alex@example.com",
  "layer2_summary": {
    "final_score": 82,
    "decision": "shortlist",
    "strengths": ["Strong Python", "Domain-aligned experience"],
    "weaknesses": ["No Kubernetes experience"],
    "ai_reasoning": "..."
  },
  "layer3_summary": {
    "final_exam_score": 74.5,
    "highest_level_reached": 4,
    "hire_recommendation": "conditional_hire",
    "skill_performance_map": { "Python": 88, "LLMs": 75 },
    "ai_evaluation_summary": "..."
  },
  "combined_recommendation": "conditional_hire",
  "combined_confidence": 0.83,
  "review_status": "PENDING_REVIEW"
}
```

---

### 4.2 Explainability Formatter

**Purpose:** Transform AI scores and model outputs into clear, non-technical language that HR users, technical managers, and compliance officers can all understand and act on.

**Output Format Per Candidate (Displayed in Dashboard)**

```
CANDIDATE: Alex Johnson
ROLE: Senior AI Engineer
──────────────────────────────────────────
OVERALL AI RECOMMENDATION: Conditional Hire

SCORE BREAKDOWN:
  Resume & Profile Analysis:    82 / 100
  Assessment Performance:       74.5 / 100
  Combined Confidence:          83%

TECHNICAL SKILLS:
  Python             ████████░░  88%  ✓ Strong
  LLMs               ███████░░░  75%  ✓ Adequate
  FastAPI            ████████░░  82%  ✓ Strong
  System Design      ██████░░░░  65%  ⚠ Below Senior Level
  Kubernetes         ██░░░░░░░░  20%  ✗ Not Demonstrated

AI REASONING:
  Candidate shows strong practical AI engineering skills with
  clear evidence from GitHub and project history. System design
  thinking does not yet match senior architect expectations.
  Kubernetes gap is a preferred skill, not required.

STRENGTHS:
  • Verified 3.5 years Python/FastAPI production experience
  • Active GitHub: 40+ commits/month on relevant projects
  • LLM integration demonstrated in personal projects

RED FLAGS:
  None detected.

EXAMAINATION NOTES:
  Reached Level 4 of 5. Failed to advance to Level 5 simulation.
  L4 system design score (62%) was above cutoff (55%) but indicates
  a growth area.
──────────────────────────────────────────
ACTION REQUIRED: Approve / Reject / Override / Escalate
```

---

### 4.3 Human Review Dashboard

**Purpose:** The primary interface where HR, technical reviewers, and hiring managers interact with AI-generated recommendations.

**Dashboard Features**

**Candidate List View**
- Ranked list of all candidates for a job
- Color-coded by AI recommendation (green = hire, yellow = conditional, red = reject)
- Quick filters: by score range, recommendation type, level reached, skill gaps
- Bulk action support: batch approve or reject filtered groups

**Individual Candidate View**
- Full candidate dossier as formatted by Explainability Formatter
- Skill heatmap visualization
- Side-by-side comparison with other shortlisted candidates
- Full exam response history (reviewable per question)
- AI reasoning trace (expandable, full detail)
- Override panel with mandatory justification text field

**Comparison View**
- Place up to 4 candidates side by side
- Direct score comparison across all dimensions
- AI summary of key differentiators between candidates

---

### 4.4 Approval Workflow Engine

**Purpose:** Enforce the correct review and approval process based on organization configuration.

**Workflow Modes**

**Mode 1 — Simple (Small Teams / Startups)**
- Single HR reviewer
- One-click approve or reject
- Optional note field

**Mode 2 — Standard (Mid-size Teams)**
- HR reviews first
- Technical reviewer validates skill scores
- Either can approve; both can flag for escalation

**Mode 3 — Enterprise (Multi-stage)**
- HR Reviewer → Technical Reviewer → Hiring Manager (sequential)
- All three must approve for a strong hire
- Any one can trigger escalation to senior decision maker
- Weighted voting on override decisions (configurable)

**Threshold-Based Auto-Routing (Optional)**
Organizations can configure: candidates scoring above 90 combined can be auto-advanced to interview scheduling without waiting for initial review. This is opt-in and requires explicit activation.

---

### 4.5 Candidate Decision States

```
PENDING_REVIEW
      │
      ▼
UNDER_HUMAN_REVIEW
      │
   ┌──┴──────────────┬─────────────────┐
   ▼                 ▼                 ▼
APPROVED           REJECTED        OVERRIDDEN
   │                 │                 │
   ▼                 ▼                 ▼
[Interview         [Notify         [Reranked +
 Scheduled]       Candidate]       Re-reviewed]
                                       │
                               ESCALATED (optional)
                                       │
                               SENIOR_REVIEW_PENDING
```

---

### 4.6 Override & Feedback Capture System

**Purpose:** Allow human reviewers to disagree with AI recommendations — and capture that disagreement as structured learning data.

**Override Types**

| Override Type | Description | Example |
|---------------|-------------|---------|
| Promote | Move low-scored candidate higher | Cultural fit observed in portfolio |
| Demote | Move high-scored candidate lower | Domain mismatch not caught by AI |
| Reject-Despite-High-Score | Reject candidate above threshold | Internal policy or role change |
| Approve-Despite-Low-Score | Approve candidate below threshold | Exceptional portfolio or referral |

**Override Rules:**
- Every override requires a written justification (minimum 20 characters)
- Override reason is categorized: technical_disagreement / cultural_fit / policy / referral / other
- All overrides are logged immutably and fed to Layer 5

---

### 4.7 Bias & Fairness Monitoring Module

**Purpose:** Continuously monitor the ranking and decision pipeline for systematic bias patterns.

**What It Monitors**

| Check | Description |
|-------|-------------|
| Demographic distribution | Are shortlisted candidates demographically diverse? |
| Score anomaly detection | Are any candidate groups consistently scoring 15%+ below average without skill explanation? |
| Override pattern analysis | Are overrides consistently promoting or demoting the same candidate profile types? |
| Historical drift | Is the system's scoring distribution shifting significantly over time? |

**Important Design Note:** Hireo does not collect demographic data directly. Bias checks use proxy signals (name analysis for gender estimation, location for geography distribution) and are designed to surface patterns for human investigation — not to make automatic adjustments. The bias module flags, it does not fix.

**Output:** Bias alert reports surfaced to Compliance Officer role in dashboard.

---

### 4.8 Audit & Compliance Logger

**Purpose:** Create a complete, immutable record of every decision made in the hiring pipeline.

**What Is Logged**

| Event | Data Captured |
|-------|---------------|
| Candidate reviewed | Reviewer ID, timestamp, duration |
| Approved | Reviewer ID, timestamp, combined score, recommendation at time of decision |
| Rejected | Reviewer ID, timestamp, reason category |
| Overridden | Reviewer ID, timestamp, override type, justification text, old vs new decision |
| Escalated | Who escalated, to whom, reason |
| Final hire decision | All reviewers who participated, final decision, timestamp |

**Immutability:** Audit records cannot be edited or deleted. They are append-only. This is enforced at the database level.

---

## 5. Human Roles

| Role | Permissions |
|------|-------------|
| HR Reviewer | View all candidates, approve/reject, write justification notes |
| Technical Reviewer | View all candidates + full exam responses, validate skill scores, flag technical inaccuracies |
| Hiring Manager | Final decision authority, can override any prior decision, access to full audit trail |
| Compliance Officer | Read-only access to all decisions and bias reports, cannot influence outcomes |
| System Admin | Configure workflow mode, user roles, approval thresholds |

---

## 6. Layer Output Contract

Layer 4 produces two outputs:

### 6.1 Final Candidate Decision Record
```json
{
  "candidate_id": "cand_8a2f91",
  "job_id": "job_9c4d1e",
  "final_decision": "approved",
  "decided_by": "hiring_manager",
  "decided_at": "2026-05-21T14:00:00Z",
  "ai_recommendation_was": "conditional_hire",
  "human_aligned_with_ai": true,
  "override_applied": false,
  "justification": "Strong applied skills, system design gap acceptable given mentorship plan.",
  "next_step": "interview_scheduled"
}
```

### 6.2 Feedback Signal (sent to Layer 5)
```json
{
  "candidate_id": "cand_8a2f91",
  "job_id": "job_9c4d1e",
  "ai_final_score": 79.2,
  "ai_recommendation": "conditional_hire",
  "human_decision": "approved",
  "override_applied": false,
  "override_type": null,
  "override_reason": null,
  "reviewer_roles_involved": ["hr_reviewer", "technical_reviewer", "hiring_manager"],
  "decision_timestamp": "2026-05-21T14:00:00Z"
}
```

---

## 7. Database Schema (Layer 4)

### hiring_decisions table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| candidate_id | UUID | FK → candidate_profiles |
| job_id | UUID | FK → hiring_requests |
| status | ENUM | pending_review, under_review, approved, rejected, overridden, escalated |
| ai_recommendation | ENUM | strong_hire, hire, conditional_hire, hold, no_hire |
| final_human_decision | ENUM | approved, rejected |
| decided_by_user_id | UUID | FK → users |
| decided_by_role | ENUM | hr_reviewer, technical_reviewer, hiring_manager |
| override_applied | BOOLEAN | |
| override_type | ENUM | Nullable |
| override_justification | TEXT | Nullable — required if override_applied |
| human_aligned_with_ai | BOOLEAN | |
| created_at | TIMESTAMP | |
| decided_at | TIMESTAMP | Nullable |

### audit_logs table (append-only)
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| event_type | ENUM | reviewed, approved, rejected, overridden, escalated |
| candidate_id | UUID | |
| job_id | UUID | |
| actor_user_id | UUID | Who performed the action |
| actor_role | ENUM | |
| event_data | JSONB | Full snapshot of decision state at time of event |
| created_at | TIMESTAMP | |

---

## 8. Implementation Guidance

**Why is override justification mandatory?** — Without required justification, overrides become meaningless data. When Layer 5 tries to learn from override patterns, it needs to know *why* humans disagreed with the AI. Free-text justification, combined with a reason category, gives Layer 5 trainable signal.

**Why immutable audit logs?** — In hiring, decisions can have legal consequences. An immutable audit trail protects the organization from "the system made the decision" deflection. Every action traces to a human actor.

**Why not auto-approve high-scoring candidates?** — The auto-routing threshold option exists but is opt-in for a reason. Removing human review entirely contradicts the platform's core design principle. It is provided as a speed optimization for high-volume situations, not as the default.

**Why separate HR Reviewer and Technical Reviewer roles?** — HR reviewers evaluate cultural, communication, and process fit. Technical reviewers validate whether AI skill scores are accurate. Neither alone has the full picture. Separating the roles ensures both dimensions are covered.

---

## 9. Key Design Principles

- **Human final authority is non-negotiable.** No candidate is hired or rejected by AI alone.
- **Every decision must be explainable.** Reviewers see reasoning, not just numbers.
- **Every override must be recorded.** Disagreement with AI is valuable training data.
- **Bias detection is continuous, not periodic.** It runs on every ranking update.
- **Audit completeness is a first-class requirement.** Incomplete audit trails are a system failure.

---

## 10. Open Questions & Future Extensions

| Item | Status | Notes |
|------|--------|-------|
| Interview scheduling integration (Calendly, Google Calendar) | Post-MVP | Auto-schedule after approval |
| Candidate notification system | Post-MVP | Automated rejection/interview emails |
| Mobile reviewer interface | Future | Quick approve/reject for hiring managers on mobile |
| Panel interview coordination | Future | Multiple interviewers, consolidated feedback |
| Offer letter generation | Future | AI-drafted offers after final approval |
