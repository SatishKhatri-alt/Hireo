# Layer 5 — Post-Hiring Feedback & Self-Improving Intelligence Layer
**Version:** 2.0
**Status:** Planned — Post-MVP Implementation
**Layer Role:** Learning from real-world hiring outcomes to continuously improve all upstream layers

---

## 1. Layer Purpose

Layer 5 is the **learning brain of Hireo**. Once a candidate is hired, the hiring process doesn't end — it produces the most valuable data the system will ever receive: what actually happened after the hire.

This layer closes the feedback loop. It takes real-world employee performance data, maps it back against the predictions made in Layers 2 and 3, identifies where the AI was right and where it was wrong, and systematically improves the scoring models, question banks, and evaluation logic for every future hiring cycle.

Without Layer 5, Hireo is a static AI system. With Layer 5, it becomes a self-improving hiring intelligence that gets measurably better over time.

---

## 2. System Boundaries

### This Layer IS Responsible For
- Ingesting post-hiring employee performance data
- Mapping AI predictions (Layers 2 & 3) against real-world outcomes
- Calculating prediction accuracy per role and per metric
- Generating feedback signals that improve upstream layers
- Updating scoring weights dynamically based on outcome data
- Optimizing the question bank (remove low-signal, amplify high-signal questions)
- Detecting and correcting systematic bias that compounds over hiring cycles
- Monitoring for model drift and triggering retraining when necessary
- Evaluating the quality of human override decisions

### This Layer is NOT Responsible For
- Running assessments or generating new job posts
- Making real-time hiring decisions
- Replacing human judgment in Layer 4
- Immediate (same-session) model updates — learning cycles are periodic, not instantaneous

---

## 3. End-to-End Learning Flow

```
[Employee is hired — Layer 4 Final Decision]
            │
            ▼ (Days to months later)
[Real-World Performance Data Collected]
  ├── Manager performance reviews
  ├── KPI / productivity metrics
  ├── Project delivery outcomes
  ├── Peer feedback
  ├── Retention / attrition signals
  └── Promotion timeline data
            │
            ▼
[Performance Mapping Engine]
  Maps: AI prediction vs actual outcome
  Calculates: prediction error per hire
            │
            ▼
[Candidate Outcome Scoring System]
  Builds: unified real-world success score
  per hired candidate
            │
            ▼
[Feedback Signal Generator]
  Produces: positive / negative / neutral
  learning signals per decision type
            │
            ▼
[Model Improvement Engine]
  Updates: scoring weights, question bank,
  role-fit models, bias corrections
            │
            ▼
[Drift Detection System]
  Monitors: prediction accuracy over time
  Triggers: retraining if drift detected
            │
            ▼
[Skill Graph Evolution System]
  Updates: emerging skills, obsolete skills,
  industry demand shifts
            │
            ▼
[Improved Layers 2, 3, 4 — Next Hiring Cycle]
```

---

## 4. Layer Inputs

Layer 5 consumes data from two sources:

### 4.1 Real-World Performance Data (External Input)
This data comes from HR systems, manager tools, or direct reporting integrations:

| Data Point | Collection Method | Timing |
|------------|-----------------|--------|
| 30/60/90-day manager review | HR system integration or manual form | 1–3 months post-hire |
| KPI achievement rate | Performance management system | 3–6 months post-hire |
| Project delivery outcomes | Project management tool integration | Ongoing |
| Peer feedback score | Internal survey or 360 tool | 6 months post-hire |
| Retention status | HR system | 6–12 months post-hire |
| Promotion timeline | HR system | 12–24 months post-hire |
| Training completion | LMS integration | 3–6 months post-hire |

### 4.2 System Decision Data (from Layer 4)
Pulled from the feedback store populated by Layer 4:

```json
{
  "candidate_id": "cand_8a2f91",
  "job_id": "job_9c4d1e",
  "ai_predicted_score": 79.2,
  "ai_recommendation": "conditional_hire",
  "human_decision": "approved",
  "override_applied": false,
  "layer2_scores": { "skill_match": 88, "experience_depth": 79 },
  "layer3_scores": { "technical_proficiency": 78, "creativity_index": 68 },
  "hire_date": "2026-06-01"
}
```

---

## 5. Sub-System Specifications

---

### 5.1 Performance Mapping Engine

**Purpose:** Calculate how accurate the AI's predictions were by comparing predicted hire quality against measured real-world outcomes.

**Mapping Logic**

For each hired candidate:
- `predicted_quality_score` = combined Layer 2 + Layer 3 score (normalized 0–100)
- `actual_quality_score` = computed from real-world performance data (see 5.2)
- `prediction_error` = |predicted_quality_score − actual_quality_score|

**Output Metrics**
- Per-hire prediction error
- Per-role average prediction error
- Per-feature contribution accuracy (which Layer 2 features best predicted actual performance?)
- Human override success rate (did human overrides improve or worsen outcomes?)

---

### 5.2 Candidate Outcome Scoring System

**Purpose:** Build a single, objective "real-world success score" for each hired candidate based on post-hire performance data.

**Scoring Formula (Default)**
```
Real-World Success Score =
  (0.30 × manager_review_score)
+ (0.25 × kpi_achievement_rate)
+ (0.20 × peer_feedback_score)
+ (0.15 × retention_stability_score)
+ (0.10 × growth_trajectory_score)
```

**Score Interpretation**

| Score Range | Outcome Label |
|-------------|---------------|
| 85–100 | Excellent hire — exceeded expectations |
| 70–84 | Good hire — met expectations |
| 55–69 | Borderline hire — partial success |
| 40–54 | Poor hire — below expectations |
| 0–39 | Failed hire — significant mismatch |

**Note:** These weights are themselves learnable. Over time, Layer 5 identifies which performance dimensions are most predictive of long-term success for specific role types and adjusts the formula accordingly.

---

### 5.3 Feedback Signal Generator

**Purpose:** Transform prediction error and outcome data into actionable training signals for model improvement.

**Signal Types**

| Signal | Trigger Condition | Effect |
|--------|------------------|--------|
| Strong Positive | Predicted ≥ 75, Actual ≥ 80 | Reinforce current scoring weights |
| False Positive | Predicted ≥ 75, Actual ≤ 55 | Penalize overconfident features |
| False Negative | Predicted ≤ 55, Actual ≥ 75 | Identify underweighted signals |
| Override Success | Human overrode AI + outcome was good | Increase human trust weight for that override type |
| Override Failure | Human overrode AI + outcome was poor | Decrease influence of that override category |
| Neutral | Prediction error < 10 points | Minor weight nudge, no major adjustment |

---

### 5.4 Model Improvement Engine

**Purpose:** Apply feedback signals to update system logic across Layers 2, 3, and 4.

#### A. Dynamic Weight Adjustment (Layer 2 Scoring)
Based on accumulated feedback, the system adjusts the importance of each scoring feature:

```
Example:
  Before feedback: project_quality_score weight = 0.20
  After 50 cycles:  project_quality_score weight = 0.25
  Reason: project quality was the strongest predictor of
          real-world performance for AI Engineer roles
```

Weight adjustments are:
- Bounded (no single feature can exceed 0.40 weight)
- Role-specific (AI Engineer weights ≠ Teacher weights)
- Gradual (max ±0.02 adjustment per feedback cycle)
- Logged with justification for auditability

#### B. Question Bank Optimization (Layer 3)
Every exam question is tagged with:
- Which role it was used in
- What score the candidate achieved on it
- What the candidate's real-world outcome was

Questions that consistently fail to predict real performance are flagged as low-signal and removed from active use. Questions with high correlation to real-world success are promoted and weighted more heavily in future blueprints.

#### C. Role-Fit Model Refinement
As hiring data accumulates, the system builds better mappings between candidate profile shapes (skill combinations, experience patterns) and successful role outcomes. A "Senior AI Engineer" at a startup may require a very different profile than one at an enterprise — Layer 5 learns this distinction from outcome data.

#### D. Bias Correction Module
If Layer 5 detects that a consistently penalized candidate feature (e.g., non-traditional education path) actually produces good real-world outcomes, it flags this as a potential scoring bias and recommends weight recalibration. Human approval is required before any bias correction is applied.

---

### 5.5 Skill Graph Evolution System

**Purpose:** Keep the skill taxonomy and skill-importance weights aligned with real-world industry changes.

**Functions**

| Function | Description |
|----------|-------------|
| Emerging skill detection | New technologies showing up in high-performing candidate profiles |
| Obsolete skill flagging | Skills no longer correlated with performance get reduced weight |
| Skill importance re-ranking | Which skills best predict performance in each role, updated quarterly |
| Synonym resolution | "LLMs", "Large Language Models", "Generative AI" treated as one concept |
| Adjacent skill mapping | New relationships discovered between skills based on co-occurrence in successful profiles |

---

### 5.6 Human Decision Calibration Module

**Purpose:** Evaluate whether human overrides in Layer 4 are improving or hurting hiring outcomes.

**Calibration Logic**
- For every override, Layer 5 tracks the hired candidate's real-world outcome
- If overrides of type X consistently improve outcomes → increase reviewer trust weight for that pattern
- If overrides of type X consistently hurt outcomes → surface this to Compliance Officer for review

**Output:**
- Per-reviewer reliability score (used in workflow weighting, not published to the reviewer)
- Override category success rates (shown in analytics dashboard)
- Recommendation: "Human reviewers are adding value in domain X but not in domain Y"

**Important:** Reviewer reliability scores are never used to restrict human authority. They inform, they do not constrain.

---

### 5.7 Drift Detection System

**Purpose:** Detect when the AI system's prediction accuracy degrades over time and trigger corrective action.

**Drift Types**

| Type | Cause | Detection Method |
|------|-------|-----------------|
| Data drift | Candidate pool characteristics changing | Statistical distribution comparison |
| Concept drift | What makes a good hire is changing (job market evolution) | Prediction error trend analysis |
| Label drift | Performance evaluation standards changing in the organization | Outcome score distribution shift |

**Thresholds (Default)**
- Warning: Rolling 30-day prediction error increases by >10%
- Critical: Rolling 30-day prediction error increases by >20%

**Actions**
- Warning → flag in analytics dashboard, initiate review
- Critical → trigger weight recalibration cycle, notify system admin

---

## 6. Layer Output (What Gets Updated)

After each feedback cycle, Layer 5 produces updates that are applied to upstream layers:

### 6.1 Updated Scoring Configuration (→ Layer 2)
New feature weights per role type, validated by system admin before deployment.

### 6.2 Question Bank Updates (→ Layer 3)
- Retired question list (low-signal questions removed)
- Promoted question list (high-signal questions weighted up)
- New question generation prompts based on high-performing candidate profiles

### 6.3 Role Intelligence Updates (→ Layers 2 & 3)
Updated skill importance maps and role-fit profiles per domain.

### 6.4 Bias Correction Proposals (→ Layer 2, requires human approval)
Flagged scoring biases with proposed corrections and impact analysis.

### 6.5 Hiring Performance Dashboard (→ All Stakeholders)
```
Hireo Hiring Intelligence Report — Q2 2026
──────────────────────────────────────────
Prediction Accuracy:         78% (↑ 4% from Q1)
False Positive Rate:         12% (↓ 3% from Q1)
False Negative Rate:         10% (↓ 1% from Q1)
Human Override Success Rate: 71%
Average Time-to-Hire:        8.2 days (↓ 2.1 days)
Bias Alerts Issued:          2 (both resolved)
Most Predictive Feature:     project_quality_score (r=0.74)
Least Predictive Feature:    education_relevance_score (r=0.21)
```

---

## 7. Feedback Loop Cycle

```
1. Hire made (Layer 4 final decision)
        │
        ▼ (30–90 days)
2. Early performance data collected
        │
        ▼ (90–180 days)
3. Full performance data available
        │
        ▼
4. Layer 5 computes real-world success score
        │
        ▼
5. Prediction error calculated
        │
        ▼
6. Feedback signals generated
        │
        ▼
7. Model weights updated (pending admin review)
        │
        ▼
8. Updated models deployed to Layers 2 & 3
        │
        ▼
9. Next hiring cycle uses improved models
```

---

## 8. Known Risks & Engineering Mitigations

| Risk | Description | Mitigation |
|------|-------------|------------|
| Delayed feedback | Performance data arrives 3–6 months after hiring | Design for asynchronous, time-delayed processing — never block on this data |
| Noisy performance data | Manager reviews are subjective and inconsistent | Use multiple data sources; flag single-source outliers for exclusion |
| Attribution problem | Employee performance depends on team, environment, management — not just their own skills | Use longitudinal data (12+ months) and control for team context where possible |
| Bias amplification | If historical hires were biased, learning from them amplifies bias | Require human approval for all bias-correction changes; surface bias indicators proactively |
| Overfitting to recent data | Recent hires dominate learning signal | Use rolling windows with decay weighting — older data still counts, just less |
| Small sample problem | Early-stage Hireo has few data points | Use conservative weight adjustments; require minimum N=20 before updating any role-specific model |

---

## 9. Database Schema (Layer 5)

### employee_performance_records table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| candidate_id | UUID | FK → candidate_profiles |
| job_id | UUID | FK → hiring_requests |
| hire_date | DATE | |
| manager_review_score | DECIMAL | 0–100, nullable until available |
| kpi_achievement_rate | DECIMAL | 0–100, nullable |
| peer_feedback_score | DECIMAL | 0–100, nullable |
| retention_status | ENUM | active, resigned, terminated, promoted |
| promotion_months | INTEGER | Months from hire to first promotion, nullable |
| real_world_success_score | DECIMAL | Computed composite score |
| data_completeness | DECIMAL | % of expected data points collected |
| last_updated | TIMESTAMP | |

### model_update_log table
| Column | Type | Notes |
|--------|------|-------|
| id | UUID | Primary key |
| update_type | ENUM | weight_adjustment, question_retirement, bias_correction, drift_recalibration |
| affected_layer | ENUM | layer_2, layer_3, layer_4 |
| affected_role | VARCHAR | Role type affected (or "all") |
| change_description | TEXT | What changed and why |
| before_config | JSONB | Configuration before update |
| after_config | JSONB | Configuration after update |
| approved_by | UUID | FK → users (admin who approved) |
| applied_at | TIMESTAMP | |

---

## 10. Implementation Guidance

**Why is Layer 5 post-MVP?** — You need real hiring data before this layer has anything to learn from. Building the feedback loop before you have 50+ hires with performance outcomes is premature optimization. Focus on Layers 1–4 first, instrument everything for future Layer 5 consumption, then activate Layer 5 when data is available.

**Instrument now, activate later.** Even in MVP, Layer 4 must log all decisions in the feedback store format Layer 5 expects. Don't retrofit logging — build it from day one. The performance records table should exist immediately; it will just be empty until employees are hired and performance data flows in.

**Weight changes require human approval.** Never auto-deploy model weight changes. Every change goes through a review step where a system admin sees: what changed, why, what data drove it, and what the projected impact is. This is not bureaucracy — it is responsible AI.

**Minimum data thresholds.** Set hard minimums before any model update: at least 20 data points for role-specific updates, at least 100 for system-wide changes. Updating models on 5 data points produces noise, not signal.

---

## 11. Future Extensions

### Hiring Intelligence Core (HIC)
A global cross-organization learning system where (with explicit consent) anonymized hiring outcome data from multiple Hireo customers contributes to shared benchmarks. Enables "what profile of AI Engineer succeeds at Series B startups" insights that no single company's data could produce.

### Predictive Hiring Mode
Before making a hiring decision, the system estimates: "Given this candidate profile and this role, what is the probability of success at 6 months?" Based on historical outcome data from similar profiles in similar roles.

### Automated A/B Testing of Scoring Models
Deploy two scoring configurations to different job pipelines simultaneously, measure which produces better real-world outcomes, and adopt the winner.
