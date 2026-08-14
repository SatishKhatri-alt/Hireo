from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from enum import Enum
import uuid


# ─────────────────────────────────────────────
# EXAM START
# ─────────────────────────────────────────────

class StartExamRequest(BaseModel):
    candidate_id: str
    job_id: str


class StartExamResponse(BaseModel):
    status: str
    session_id: str
    candidate_id: str
    job_id: str
    blueprint: Dict[str, Any]
    first_level: int
    message: str


# ─────────────────────────────────────────────
# QUESTION DELIVERY
# ─────────────────────────────────────────────

class QuestionItem(BaseModel):
    question_id: str
    level: int
    question_type: str
    question_text: str
    options: Optional[List[str]] = None   # Only for MCQ
    time_limit_minutes: int


class LevelQuestionsResponse(BaseModel):
    session_id: str
    level: int
    level_type: str
    questions: List[QuestionItem]
    cutoff_score: int
    time_limit_minutes: int


# ─────────────────────────────────────────────
# ANSWER SUBMISSION
# ─────────────────────────────────────────────

class AnswerSubmission(BaseModel):
    question_id: str
    response: str


class LevelSubmission(BaseModel):
    session_id: str
    level: int
    answers: List[AnswerSubmission]


class LevelResult(BaseModel):
    session_id: str
    level: int
    score: float
    cutoff: int
    passed: bool
    can_proceed: bool
    message: str


# ─────────────────────────────────────────────
# FINAL EVALUATION
# ─────────────────────────────────────────────

class ExamEvaluationResponse(BaseModel):
    candidate_id: str
    job_id: str
    session_id: str
    exam_completed: bool
    highest_level_reached: int
    final_exam_score: float
    level_results: Dict[str, Any]
    scores_breakdown: Dict[str, float]
    skill_performance_map: Dict[str, float]
    hire_recommendation: str
    ai_evaluation_summary: str
    strengths: List[str]
    weaknesses: List[str]
    confidence: float
