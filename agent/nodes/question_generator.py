import json
import uuid
from langchain_groq import ChatGroq
from langchain_core.output_parsers import StrOutputParser
from dotenv import load_dotenv
from agent.prompts.job_prompts import (
    EXAM_BLUEPRINT_PROMPT,
    QUESTION_GENERATION_PROMPT,
    ANSWER_EVALUATION_PROMPT,
)

load_dotenv()


class ExamBlueprintAgent:
    def __init__(self):
        self.model = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.3)
        self.chain = EXAM_BLUEPRINT_PROMPT | self.model | StrOutputParser()

    def generate(self, state: dict) -> dict:
        raw = self.chain.invoke({
            "role_title": state["role_title"],
            "domain_type": state.get("domain_type", "software_engineering"),
            "role_seniority": state.get("role_seniority", "mid"),
            "required_skills": ", ".join(state.get("required_skills", [])),
            "experience_min": state.get("experience_min", 0),
            "experience_max": state.get("experience_max", 10),
        })
        raw = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()

        try:
            state["exam_blueprint"] = json.loads(raw)
        except json.JSONDecodeError:
            state["exam_blueprint"] = _default_blueprint(state["role_title"], state.get("required_skills", []))

        return state


class QuestionGeneratorAgent:
    def __init__(self):
        self.model = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.6)
        self.chain = QUESTION_GENERATION_PROMPT | self.model | StrOutputParser()

    def generate(self, state: dict) -> dict:
        blueprint = state.get("exam_blueprint", {})
        level = state.get("current_level", "L1")
        level_config = blueprint.get("levels", {}).get(level, {})

        raw = self.chain.invoke({
            "question_count": level_config.get("question_count", 10),
            "level": level,
            "role_title": state.get("role_title", ""),
            "level_type": level_config.get("type", "screening"),
            "level_format": level_config.get("format", "mcq_only"),
            "skill_focus": ", ".join(level_config.get("skill_focus", state.get("required_skills", []))),
            "domain_type": state.get("domain_type", "software_engineering"),
            "required_skills": ", ".join(state.get("required_skills", [])),
        })
        raw = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()

        try:
            questions = json.loads(raw)
        except json.JSONDecodeError:
            questions = []

        # Ensure each question has a unique ID
        for q in questions:
            if not q.get("question_id"):
                q["question_id"] = f"q_{uuid.uuid4().hex[:8]}"

        state["generated_questions"] = questions
        return state


class AnswerEvaluatorAgent:
    def __init__(self):
        self.model = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.1)
        self.chain = ANSWER_EVALUATION_PROMPT | self.model | StrOutputParser()

    def evaluate(self, state: dict) -> dict:
        blueprint = state.get("exam_blueprint", {})
        level = state.get("current_level", "L1")
        level_config = blueprint.get("levels", {}).get(level, {})
        cutoff = level_config.get("cutoff_score", 60)

        answers_to_evaluate = state.get("answers_to_evaluate", [])

        # Format Q&A for the prompt
        qa_text = ""
        for item in answers_to_evaluate:
            qa_text += f"\nQuestion ({item.get('question_type', 'mcq')}): {item.get('question_text', '')}\n"
            if item.get("options"):
                qa_text += f"Options: {item['options']}\n"
            if item.get("correct_answer"):
                qa_text += f"Correct Answer: {item['correct_answer']}\n"
            qa_text += f"Candidate Response: {item.get('candidate_response', '[blank]')}\n"
            qa_text += "---\n"

        raw = self.chain.invoke({
            "level": level,
            "questions_and_answers": qa_text,
            "cutoff": cutoff,
        })
        raw = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()

        try:
            result = json.loads(raw)
        except json.JSONDecodeError:
            result = {
                "evaluated_answers": [],
                "level_score": 0,
                "level_passed": False,
                "level_cutoff": cutoff,
            }

        state["evaluated_answers"] = result.get("evaluated_answers", [])
        state["level_score"] = result.get("level_score", 0)
        state["level_passed"] = result.get("level_passed", False)
        state["level_cutoff"] = cutoff

        return state


# ─────────────────────────────────────────────
# NODE FUNCTIONS (called by pipeline/service)
# ─────────────────────────────────────────────

async def exam_blueprint_node(state: dict) -> dict:
    agent = ExamBlueprintAgent()
    return agent.generate(state)


async def question_generator_node(state: dict) -> dict:
    agent = QuestionGeneratorAgent()
    return agent.generate(state)


async def answer_evaluator_node(state: dict) -> dict:
    agent = AnswerEvaluatorAgent()
    return agent.evaluate(state)


# ─────────────────────────────────────────────
# HELPER
# ─────────────────────────────────────────────

def _default_blueprint(role_title: str, skills: list) -> dict:
    focus = skills[:3] if skills else ["general"]
    return {
        "role": role_title,
        "total_levels": 5,
        "total_questions": 25,
        "levels": {
            "L1": {"type": "screening", "question_count": 5, "format": "mcq_only", "time_limit_minutes": 10, "cutoff_score": 70, "skill_focus": focus},
            "L2": {"type": "core_knowledge", "question_count": 5, "format": "mcq_and_short_answer", "time_limit_minutes": 15, "cutoff_score": 65, "skill_focus": focus},
            "L3": {"type": "applied_skills", "question_count": 5, "format": "coding_and_scenario", "time_limit_minutes": 25, "cutoff_score": 60, "skill_focus": focus},
            "L4": {"type": "advanced_thinking", "question_count": 5, "format": "system_design_and_reasoning", "time_limit_minutes": 30, "cutoff_score": 55, "skill_focus": focus},
            "L5": {"type": "simulation", "question_count": 5, "format": "real_world_task", "time_limit_minutes": 40, "cutoff_score": 50, "skill_focus": focus},
        },
    }
