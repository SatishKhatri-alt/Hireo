from __future__ import annotations
"""
Layer 3 — Exam Service
Handles exam session management, question delivery, level scoring, and evaluation persistence.
"""
import uuid
import json
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from backend.db.models import (
    ExamSession, ExamResponse, CandidateEvaluation,
    ExamStatus, HireRecommendation, QuestionType,
)
from agent.graph.exam_pipeline import run_exam_setup, run_level_questions
from agent.nodes.question_generator import answer_evaluator_node
from agent.prompts.job_prompts import EXAM_SUMMARY_PROMPT
from langchain_groq import ChatGroq
from langchain_core.messages import HumanMessage
from backend.utils.setting import Settings

settings = Settings()

llm = ChatGroq(
    model="llama-3.3-70b-versatile",
    api_key=settings.GROQ_API_KEY,
    temperature=0.2,
)

LEVELS = ["L1", "L2", "L3", "L4", "L5"]
LEVEL_WEIGHTS = {"L1": 0.10, "L2": 0.15, "L3": 0.20, "L4": 0.25, "L5": 0.30}

# Valid question type values (matches QuestionType enum)
VALID_QUESTION_TYPES = {qt.value for qt in QuestionType}


def _safe_question_type(raw: str) -> str:
    """Map LLM-returned question type string to a valid QuestionType enum value.
    Falls back to 'mcq' if the value is unrecognised."""
    cleaned = raw.strip().lower().replace(" ", "_") if raw else "mcq"
    return cleaned if cleaned in VALID_QUESTION_TYPES else "mcq"


# ─────────────────────────────────────────────
# SESSION MANAGEMENT
# ─────────────────────────────────────────────

def create_exam_session(db: Session, candidate_id: uuid.UUID, job_id: uuid.UUID) -> ExamSession:
    session = ExamSession(
        candidate_id = candidate_id,
        job_id       = job_id,
        status       = ExamStatus.not_started,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def get_exam_session(db: Session, session_id: uuid.UUID) -> ExamSession | None:
    return db.query(ExamSession).filter(ExamSession.id == session_id).first()


def get_session_for_candidate(db: Session, candidate_id: uuid.UUID, job_id: uuid.UUID) -> ExamSession | None:
    return db.query(ExamSession).filter(
        ExamSession.candidate_id == candidate_id,
        ExamSession.job_id == job_id,
    ).first()


def start_session(db: Session, session: ExamSession, blueprint: dict) -> None:
    session.blueprint  = blueprint
    session.status     = ExamStatus.in_progress
    session.started_at = datetime.now(timezone.utc)
    db.commit()


def complete_session(db: Session, session: ExamSession) -> None:
    session.status       = ExamStatus.completed
    session.completed_at = datetime.now(timezone.utc)
    db.commit()


# ─────────────────────────────────────────────
# QUESTION DELIVERY
# ─────────────────────────────────────────────

async def generate_level_questions(
    session: ExamSession,
    level: str,
    role_title: str,
    domain_type: str,
    required_skills: list,
) -> list[dict]:
    blueprint = session.blueprint

    if blueprint:
        result = await run_level_questions(
            blueprint       = blueprint,
            level           = level,
            role_title      = role_title,
            domain_type     = domain_type,
            required_skills = required_skills,
        )
    else:
        result = await run_exam_setup({
            "candidate_id":    str(session.candidate_id),
            "job_id":          str(session.job_id),
            "role_title":      role_title,
            "domain_type":     domain_type,
            "role_seniority":  "mid",
            "required_skills": required_skills,
            "experience_min":  0,
            "experience_max":  10,
            "current_level":   level,
        })

    return result.get("generated_questions", [])


# ─────────────────────────────────────────────
# RESPONSE PERSISTENCE
# ─────────────────────────────────────────────

def save_exam_responses(
    db: Session,
    session_id: uuid.UUID,
    level_int: int,
    questions: list[dict],
    answers: list[dict],
) -> list[ExamResponse]:
    """
    Save candidate answer records (before evaluation).
    FIX: question_type is an Enum column — must receive a valid enum value string,
    not an arbitrary LLM-returned string.
    """
    answer_map = {a["question_id"]: a["response"] for a in answers}
    records = []

    for q in questions:
        record = ExamResponse(
            session_id         = session_id,
            level              = level_int,
            question_id        = uuid.UUID(q["question_id"]) if q.get("question_id") else None,
            question_text      = q.get("question_text", ""),
            # ← FIX: validate and normalise before writing to Enum column
            question_type      = _safe_question_type(q.get("question_type", "mcq")),
            options            = q.get("options") or [],
            correct_answer     = q.get("correct_answer", ""),
            candidate_response = answer_map.get(q.get("question_id", ""), ""),
            max_score          = 10.0 * float(q.get("difficulty_weight", 1.0)),
        )
        db.add(record)
        records.append(record)

    db.commit()
    return records


def update_evaluated_responses(db: Session, session_id: uuid.UUID, level_int: int, evaluated: list[dict]) -> None:
    eval_map = {e.get("question_id", ""): e for e in evaluated}

    responses = db.query(ExamResponse).filter(
        ExamResponse.session_id == session_id,
        ExamResponse.level == level_int,
    ).all()

    for resp in responses:
        key = str(resp.question_id) if resp.question_id else ""
        if key in eval_map:
            resp.score_awarded = eval_map[key].get("score_awarded", 0)
            resp.ai_evaluation = eval_map[key].get("ai_evaluation", "")
            resp.evaluated_at  = datetime.now(timezone.utc)

    db.commit()


# ─────────────────────────────────────────────
# LEVEL SCORING
# ─────────────────────────────────────────────

async def score_level(questions: list[dict], answers: list[dict], blueprint: dict, level: str) -> dict:
    answer_map = {a["question_id"]: a["response"] for a in answers}

    answers_to_evaluate = [
        {**q, "candidate_response": answer_map.get(q.get("question_id", ""), "")}
        for q in questions
    ]

    state = {
        "exam_blueprint":      blueprint,
        "current_level":       level,
        "answers_to_evaluate": answers_to_evaluate,
    }

    result = await answer_evaluator_node(state)
    return {
        "score":     result.get("level_score", 0),
        "passed":    result.get("level_passed", False),
        "cutoff":    result.get("level_cutoff", 60),
        "evaluated": result.get("evaluated_answers", []),
    }


# ─────────────────────────────────────────────
# FINAL EVALUATION
# ─────────────────────────────────────────────

async def generate_final_evaluation(
    db: Session,
    session: ExamSession,
    candidate_id: uuid.UUID,
    job_id: uuid.UUID,
    candidate_name: str,
    role_title: str,
    level_results: dict,
) -> CandidateEvaluation:
    total_weight = 0.0
    weighted_sum = 0.0
    highest_level = 0

    for level, result in level_results.items():
        if result.get("score") is not None:
            lvl_num = int(level[1])
            weight  = LEVEL_WEIGHTS.get(level, 0.15)
            weighted_sum  += result["score"] * weight
            total_weight  += weight
            highest_level  = max(highest_level, lvl_num)

    final_score = round((weighted_sum / total_weight) if total_weight > 0 else 0.0, 2)

    responses   = db.query(ExamResponse).filter(ExamResponse.session_id == session.id).all()
    skill_map   = _compute_skill_performance(responses)

    scores_breakdown = {
        "technical_proficiency":  _avg_level_scores(level_results, ["L1", "L2", "L3"]),
        "problem_solving":        _avg_level_scores(level_results, ["L3"]),
        "system_design_ability":  _avg_level_scores(level_results, ["L4"]),
        "creativity_index":       round(final_score * 0.9, 2),
        "cognitive_quality_score": round(final_score * 0.95, 2),
        "communication_quality":  _avg_level_scores(level_results, ["L2"]),
    }

    summary_data = await _generate_ai_summary(
        role_title        = role_title,
        candidate_name    = candidate_name,
        highest_level     = highest_level,
        level_results     = level_results,
        skill_performance = skill_map,
        scores_breakdown  = scores_breakdown,
    )

    evaluation = CandidateEvaluation(
        candidate_id          = candidate_id,
        job_id                = job_id,
        session_id            = session.id,
        final_exam_score      = final_score,
        highest_level_reached = highest_level,
        level_results         = level_results,
        scores_breakdown      = scores_breakdown,
        skill_performance_map = skill_map,
        hire_recommendation   = _map_hire_recommendation(summary_data.get("hire_recommendation", "hold")),
        ai_evaluation_summary = summary_data.get("ai_evaluation_summary", ""),
        strengths             = summary_data.get("strengths", []),
        weaknesses            = summary_data.get("weaknesses", []),
        confidence            = summary_data.get("confidence", 0.7),
    )

    db.add(evaluation)
    db.commit()
    db.refresh(evaluation)
    return evaluation


def get_candidate_evaluation(db: Session, candidate_id: uuid.UUID, job_id: uuid.UUID) -> CandidateEvaluation | None:
    return db.query(CandidateEvaluation).filter(
        CandidateEvaluation.candidate_id == candidate_id,
        CandidateEvaluation.job_id == job_id,
    ).first()


# ─────────────────────────────────────────────
# HELPERS
# ─────────────────────────────────────────────

def _compute_skill_performance(responses: list) -> dict:
    skill_scores: dict[str, list[float]] = {}
    for r in responses:
        key = r.question_type if r.question_type else "general"
        if r.score_awarded is not None and r.max_score and r.max_score > 0:
            pct = (r.score_awarded / r.max_score) * 100
            skill_scores.setdefault(key, []).append(pct)
    return {k: round(sum(v) / len(v), 2) for k, v in skill_scores.items() if v}


def _avg_level_scores(level_results: dict, levels: list) -> float:
    scores = [
        level_results[l]["score"]
        for l in levels
        if l in level_results and level_results[l].get("score") is not None
    ]
    return round(sum(scores) / len(scores), 2) if scores else 0.0


def _map_hire_recommendation(value: str) -> HireRecommendation:
    mapping = {
        "strong_hire":      HireRecommendation.strong_hire,
        "hire":             HireRecommendation.hire,
        "conditional_hire": HireRecommendation.conditional_hire,
        "hold":             HireRecommendation.hold,
        "no_hire":          HireRecommendation.no_hire,
    }
    return mapping.get(value, HireRecommendation.hold)


async def _generate_ai_summary(
    role_title: str,
    candidate_name: str,
    highest_level: int,
    level_results: dict,
    skill_performance: dict,
    scores_breakdown: dict,
) -> dict:
    prompt = EXAM_SUMMARY_PROMPT.format(
        role_title            = role_title,
        candidate_name        = candidate_name,
        highest_level         = highest_level,
        level_results         = json.dumps(level_results),
        skill_performance     = json.dumps(skill_performance),
        technical_score       = scores_breakdown.get("technical_proficiency", 0),
        problem_solving_score = scores_breakdown.get("problem_solving", 0),
        creativity_score      = scores_breakdown.get("creativity_index", 0),
    )

    response = llm.invoke([HumanMessage(content=prompt)])
    raw = response.content.strip().replace("```json", "").replace("```", "").strip()

    try:
        return json.loads(raw)
    except Exception:
        return {
            "hire_recommendation":   "hold",
            "ai_evaluation_summary": "Evaluation complete. Manual review recommended.",
            "strengths":  [],
            "weaknesses": [],
            "confidence": 0.6,
        }
