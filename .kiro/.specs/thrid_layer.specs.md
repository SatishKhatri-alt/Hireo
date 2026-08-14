# Layer 3 — Role-Adaptive Compact Examination Engine (RACEE-Core)
**Version:** 2.0
**Status:** Design Complete — Implementation Ready
**Layer Role:** Role-specific, multi-level candidate evaluation and assessment

---

## 1. Layer Purpose

Layer 3 is the **evaluation engine** of Hireo. After Layer 2 identifies and ranks promising candidates, Layer 3 puts them through a structured, role-adaptive examination designed to measure real capability — not memorization.

RACEE-Core replaces generic MCQ tests with a **5-level progressive examination system** that adapts question difficulty, type, and domain based on the specific role being hired for. A teacher candidate and a software engineer candidate will have completely different exams — both generated and evaluated by AI.

---

## 2. System Boundaries

### This Layer IS Responsible For
- Receiving shortlisted candidates from Layer 2
- Understanding the job role and generating a role-specific exam blueprint
- Generating 10–15 high-signal questions per exam level
- Executing a 5-level progressive examination (L1 → L5)
- Enforcing cutoff-based progression (fail a cutoff → stop, don't proceed)
- Evaluating responses across technical, cognitive, and creativity dimensions
- Applying negative marking and skill-based threshold enforcement
- Generating a unified candidate evaluation profile

### This Layer is NOT Responsible For
- Sourcing or ranking candidates (Layer 2)
- Human review of results (Layer 4)
- Making final hiring decisions
- Anti-cheat enforcement (post-MVP)

---

## 3. End-to-End Examination Flow

```
[Shortlisted Candidate Profile — from Layer 2]
            │
            ▼
[Job Understanding & Role Parser]
  Extracts: required skills, domain type,
  experience level, role context
            │
            ▼
[Exam Blueprint Generator]
  Defines: level-wise question distribution,
  skill weights, difficulty curve,
  creativity vs technical ratio
            │
            ▼
[Role-Adaptive Question Engine]
  Generates: 10–15 questions per level
  Types: MCQ, coding, scenario, open-ended,
         system design, creativity challenges
            │
            ▼
[Level Executor: L1 → L5 (progressive)]
  Each level unlocks only if cutoff is passed
            │
            ├── L1: Screening (basic MCQs)
            ├── L2: Core Knowledge
            ├── L3: Applied Skills
            ├── L4: Advanced Thinking
            └── L5: Real-World Simulation
            │
            ▼
[Scoring & Cutoff Controller]
  Tracks score, applies negative marking,
  enforces level thresholds
            │
            ▼
[Cognitive & Creativity Evaluation Module]
  Runs in parallel with L3–L5
  Evaluates reasoning quality and originality
            │
            ▼
[Unified Candidate Evaluation Profile]
  Final output → Layer 4 (HR Dashboard)
```

---

## 4. Layer Input Contract

Received from Layer 2:

```json
{
  "candidate_id": "cand_8a2f91",
  "job_id": "job_9c4d1e",
  "role_title": "Senior AI Engineer",
  "experience_level": "senior",
  "domain_type": "ai_ml",
  "required_skills": ["Python", "LLMs", "FastAPI"],
  "preferred_skills": ["LangChain", "Docker"],
  "layer2_scores": {
    "final_score": 82,
    "skill_match_score": 88,
    "decision": "shortlist"
  }
}
```

---

## 5. Sub-System Specifications

---

### 5.1 Job Understanding & Role Parser

**Purpose:** Extract the examination context from the job profile.

**Outputs:**
- `domain_type` — ai_ml / software_engineering / design / finance / teaching / healthcare / other
- `role_seniority` — junior / mid / senior / lead
- `skill_focus_areas` — top 5 skills to examine (from required + preferred)
- `role_context` — startup / enterprise / research / education
- `exam_persona` — which question style profile to apply

---

### 5.2 Exam Blueprint Generator

**Purpose:** Define the structure of the examination before any questions are generated.

**Blueprint Example — Senior AI Engineer**
```json
{
  "role": "Senior AI Engineer",
  "total_levels": 5,
  "levels": {
    "L1": {
      "type": "screening",
      "question_count": 10,
      "format": "mcq_only",
      "time_limit_minutes": 15,
      "cutoff_score": 70,
      "skill_focus": ["Python fundamentals", "ML basics", "API concepts"]
    },
    "L2": {
      "type": "core_knowledge",
      "question_count": 12,
      "format": "mcq_and_short_answer",
      "time_limit_minutes": 20,
      "cutoff_score": 65,
      "skill_focus": ["LLM concepts", "neural networks", "FastAPI design"]
    },
    "L3": {
      "type": "applied_skills",
      "question_count": 10,
      "format": "coding_and_scenario",
      "time_limit_minutes": 40,
      "cutoff_score": 60,
      "skill_focus": ["API debugging", "model integration", "data pipeline reasoning"]
    },
    "L4": {
      "type": "advanced_thinking",
      "question_count": 8,
      "format": "system_design_and_reasoning",
      "time_limit_minutes": 45,
      "cutoff_score": 55,
      "skill_focus": ["LLM system architecture", "RAG design", "optimization trade-offs"]
    },
    "L5": {
      "type": "simulation",
      "question_count": 5,
      "format": "real_world_task",
      "time_limit_minutes": 60,
      "cutoff_score": 50,
      "skill_focus": ["production AI system design", "debugging real failures", "architecture decisions under constraints"]
    }
  }
}
```

---

### 5.3 Role-Adaptive Question Engine

**Purpose:** Generate questions dynamically for each level using AI, calibrated to the exam blueprint.

**Question Types**

| Type | Used In | Description |
|------|---------|-------------|
| MCQ | L1, L2 | Multiple choice, 4 options, 1 correct |
| Short Answer | L2 | 2–5 sentence written response |
| Coding Challenge | L3 | Write or debug code (language-specific) |
| Scenario-Based | L3, L4 | "You are given X situation, what do you do?" |
| System Design | L4 | Design a system or architecture with trade-off justification |
| Open-Ended Reasoning | L4, L5 | No single right answer — scored on reasoning depth |
| Real-World Simulation | L5 | Job-like task mirroring actual role responsibilities |

**Role Adaptation Examples**

| Role | Technical Weight | Creativity Weight | Communication Weight |
|------|-----------------|-------------------|---------------------|
| Senior AI Engineer | High (70%) | Medium (15%) | Medium (15%) |
| Product Designer | Medium (40%) | Very High (40%) | Medium (20%) |
| Teacher / Educator | Low (20%) | High (30%) | Very High (50%) |
| Finance Analyst | High (60%) | Low (10%) | High (30%) |
| Cybersecurity Engineer | High (75%) | Medium (15%) | Low (10%) |

---

### 5.4 Level-Based Exam Executor (L1 → L5)

#### Level 1 — Screening
- Basic eligibility validation
- Domain fundamentals MCQs
- Fast pass/fail gate (prevents unqualified candidates from consuming resources)
- Time: 15 minutes

#### Level 2 — Core Knowledge
- Domain-specific conceptual questions
- Short structured answers
- Validates theoretical depth
- Time: 20 minutes

#### Level 3 — Applied Skills
- Practical problem solving
- Code debugging or writing
- Case-based task interpretation
- Time: 40 minutes

#### Level 4 — Advanced Thinking
- System design questions
- Deep reasoning with justification required
- Optimization and trade-off analysis
- Time: 45 minutes

#### Level 5 — Simulation
- Job-like real-world task execution
- Closest approximation to actual job work
- Highest cognitive demand
- Time: 60 minutes

**Progression Rule:** A candidate must meet the cutoff score for each level to proceed to the next. Failing a cutoff ends the examination at that level. The final evaluation profile reports how far the candidate progressed.

---

### 5.5 Scoring & Cutoff Controller

**Scoring Components**

| Component | Description |
|-----------|-------------|
| Accuracy Score | Correct answer rate for objective questions |
| Difficulty Weight | Harder questions contribute more to final score |
| Reasoning Score | Quality of explanation for open-ended answers (LLM-evaluated) |
| Creativity Score | Originality and practical relevance of creative responses |
| Consistency Score | Performance consistency across questions in the same skill area |
| Negative Marking Penalty | Incorrect MCQ answers deduct points (default: -0.25 per wrong answer) |

**Level Score Formula**
```
Level Score = 
  (accuracy_score × difficulty_weight)
+ reasoning_score
+ creativity_score
+ consistency_score
- negative_marking_penalty
```

**Final Exam Score**
```
Final Exam Score = 
  Weighted average of all completed levels
  (higher levels weighted more heavily)
```

---

### 5.6 Cognitive & Creativity Evaluation Module

**Purpose:** Evaluate non-technical intelligence signals that correlate with real job performance.

**When It Runs:** Integrated into L3, L4, and L5 evaluation (not L1/L2 which are purely technical gates).

**Evaluation Dimensions**

| Dimension | What It Measures | How It's Scored |
|-----------|-----------------|-----------------|
| Originality | Does the answer go beyond obvious approaches? | LLM + rubric scoring |
| Clarity | Is the reasoning expressed clearly and logically? | Readability + structure analysis |
| Depth of Reasoning | Does the candidate understand second-order implications? | LLM evaluation against expected reasoning paths |
| Practical Relevance | Are solutions grounded in real-world feasibility? | Domain-specific rubric |
| Adaptability | Can the candidate handle changing constraints mid-question? | Scenario variant scoring |

**Scoring Output:** `creativity_index` (0–100) + `cognitive_quality_score` (0–100)

---

### 5.7 Unified Candidate Evaluation Profile (Layer Output)

This is the complete output of Layer 3, passed to Layer 4.

```json
{
  "candidate_id": "cand_8a2f91",
  "job_id": "job_9c4d1e",
  "exam_completed": true,
  "highest_level_reached": "L4",
  "level_results": {
    "L1": { "score": 85, "passed": true, "cutoff": 70 },
    "L2": { "score": 78, "passed": true, "cutoff": 65 },
    "L3": { "score": 71, "passed": true, "cutoff": 60 },
    "L4": { "score": 62, "passed": true, "cutoff": 55 },
    "L5": { "score": null, "passed": null, "note": "Not reached" }
  },
  "final_exam_score": 74.5,
  "scores_breakdown": {
    "technical_proficiency": 78,
    "problem_solving": 72,
    "system_design_ability": 65,
    "creativity_index": 68,
    "cognitive_quality_score": 71,
    "communication_quality": 69
  },
  "skill_performance_map": {
    "Python": 88,
    "LLMs": 75,
    "FastAPI": 82,
    "System Design": 65,
    "Debugging": 79
  },
  "strengths": [
    "Strong Python fundamentals",
    "Good LLM integration knowledge",
    "Clear reasoning in applied scenarios"
  ],
  "weaknesses": [
    "System design at scale needs improvement",
    "Optimization trade-offs not fully explored in L4"
  ],
  "ai_evaluation_summary": "Candidate demonstrates solid mid-to-senior level AI engineering capability. Strong applied skills but system design thinking is not yet at senior architect level. Recommend: hire for mid-senior role or consider with mentorship plan.",
  "hire_recommendation": "conditional_hire",
  "confidence": 0.81,
  "evaluated_at": "2026-05-21T11:30:00Z"
}
```

**Hire Recommendation Values**
| Value | Meaning |
|-------|---------|
| `strong_hire` | Excellent across all dimensions |
| `hire` | Solid performance, meets role requirements |
| `conditional_hire` | Good but with specific noted gaps |
| `hold` | Needs human review before deciding |
| `no_hire` | Does not meet minimum bar |

---

## 6. Question Design Principles

Good examination questions in RACEE-Core follow these rules:

**High Signal** — Every question must reveal something meaningful about the candidate's capability. Questions that test memorization of trivia are excluded.

**Role-Relevant** — Questions are generated from the actual job requirements, not from a generic question bank. An AI Engineer exam includes RAG architecture questions; a Teacher exam includes classroom management scenarios.

**Difficulty-Calibrated** — Questions are labeled L1–L5 difficulty and validated against the expected difficulty curve. An L1 question appearing in L4 is a design failure.

**Answer-Variance-Aware** — For open-ended questions, multiple valid answer paths exist. The evaluation rubric explicitly accounts for this.

---

## 7. Database Schema (Layer 3)

### exam_sessions table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| candidate_id | UUID | FK → candidate_profiles |
| job_id | UUID | FK → hiring_requests |
| blueprint | JSONB | Exam structure used |
| status | ENUM | not_started, in_progress, completed, abandoned |
| started_at | TIMESTAMP | |
| completed_at | TIMESTAMP | Nullable |

### exam_responses table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| session_id | UUID | FK → exam_sessions |
| level | INTEGER | 1–5 |
| question_id | UUID | FK → generated_questions |
| question_text | TEXT | The question asked |
| question_type | ENUM | mcq, short_answer, coding, scenario, system_design |
| candidate_response | TEXT | Raw candidate answer |
| correct_answer | TEXT | Expected answer (nullable for open-ended) |
| score_awarded | DECIMAL | |
| ai_evaluation | TEXT | LLM explanation of scoring |
| evaluated_at | TIMESTAMP | |

### candidate_evaluations table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| candidate_id | UUID | FK → candidate_profiles |
| job_id | UUID | FK → hiring_requests |
| final_exam_score | DECIMAL | |
| highest_level_reached | INTEGER | 1–5 |
| level_results | JSONB | Per-level score and pass/fail |
| scores_breakdown | JSONB | Technical, creativity, cognitive scores |
| skill_performance_map | JSONB | Per-skill scores |
| hire_recommendation | ENUM | strong_hire, hire, conditional_hire, hold, no_hire |
| ai_evaluation_summary | TEXT | |
| confidence | DECIMAL | |

---

## 8. Implementation Guidance

**Why LLM for question generation?** — A static question bank becomes stale and gameable. LLM-generated questions tailored to the specific job requirements create a fresh, relevant exam every time. The blueprint constrains the LLM so outputs are consistent in difficulty and format.

**Why deterministic scoring for MCQs but LLM scoring for open-ended?** — MCQ correctness is binary; Python handles it. Open-ended reasoning requires semantic understanding to score fairly — that's what LLMs are good at. Never use LLMs for binary correct/incorrect scoring.

**Why negative marking?** — Prevents random guessing strategies from inflating scores. Candidates who answer confidently and correctly should score higher than those who guess on every question.

**Critical:** Cache generated questions per exam session. Never regenerate questions mid-session if the candidate refreshes or reconnects.

---

## 9. Open Questions & Future Extensions

| Item | Status | Notes |
|------|--------|-------|
| Live coding environment (in-browser IDE) | Post-MVP | Real code execution, not just written answers |
| Anti-cheat system (browser monitoring, timing analysis) | Post-MVP | Behavioral anomaly detection |
| Question bank persistence and reuse | Post-MVP | Store high-performing questions for future exams |
| Multi-language support | Future | Exams in languages other than English |
| Pair programming simulation | Future | Candidate works with AI partner on live task |
