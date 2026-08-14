import json
from langchain_groq import ChatGroq
from langchain_core.output_parsers import StrOutputParser
from dotenv import load_dotenv
from agent.prompts.job_prompts import CANDIDATE_SCORER_PROMPT

load_dotenv()

# Domain-specific scoring weights
DOMAIN_WEIGHTS = {
    "software_engineering": {
        "skill_match_score": 0.25,
        "experience_depth_score": 0.20,
        "project_quality_score": 0.20,
        "github_activity_score": 0.15,
        "domain_alignment_score": 0.10,
        "communication_score": 0.10,
    },
    "ai_ml": {
        "skill_match_score": 0.25,
        "experience_depth_score": 0.20,
        "project_quality_score": 0.20,
        "github_activity_score": 0.15,
        "domain_alignment_score": 0.10,
        "communication_score": 0.10,
    },
    "teaching": {
        "skill_match_score": 0.25,
        "experience_depth_score": 0.25,
        "project_quality_score": 0.0,
        "github_activity_score": 0.0,
        "domain_alignment_score": 0.25,
        "communication_score": 0.25,
    },
    "design": {
        "skill_match_score": 0.25,
        "experience_depth_score": 0.20,
        "project_quality_score": 0.25,
        "github_activity_score": 0.0,
        "domain_alignment_score": 0.15,
        "communication_score": 0.15,
    },
    "finance": {
        "skill_match_score": 0.25,
        "experience_depth_score": 0.25,
        "project_quality_score": 0.0,
        "github_activity_score": 0.0,
        "domain_alignment_score": 0.25,
        "communication_score": 0.25,
    },
    "cybersecurity": {
        "skill_match_score": 0.25,
        "experience_depth_score": 0.20,
        "project_quality_score": 0.15,
        "github_activity_score": 0.10,
        "domain_alignment_score": 0.15,
        "communication_score": 0.15,
    },
    "devops": {
        "skill_match_score": 0.25,
        "experience_depth_score": 0.20,
        "project_quality_score": 0.15,
        "github_activity_score": 0.15,
        "domain_alignment_score": 0.15,
        "communication_score": 0.10,
    },
}

DEFAULT_WEIGHTS = DOMAIN_WEIGHTS["software_engineering"]


def _get_weights_for_domain(domain_type: str) -> dict:
    return DOMAIN_WEIGHTS.get(domain_type, DEFAULT_WEIGHTS)


def _compute_final_score(scores: dict, weights: dict = None) -> float:
    w = weights or DEFAULT_WEIGHTS
    total = sum(
        scores.get(key, 0) * weight
        for key, weight in w.items()
    )
    return round(total, 2)


def _determine_decision(final_score: float) -> str:
    if final_score >= 80:
        return "shortlist"
    elif final_score >= 60:
        return "review"
    elif final_score >= 40:
        return "borderline"
    return "reject"


class CandidateScorerAgent:
    def __init__(self):
        self.model = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.2)
        self.chain = CANDIDATE_SCORER_PROMPT | self.model | StrOutputParser()

    def score(self, state: dict) -> dict:
        parsed_resume = state.get("parsed_resume", {})
        github_analysis = state.get("github_analysis", {})

        raw = self.chain.invoke({
            "role_title": state.get("role_title", ""),
            "required_skills": ", ".join(state.get("required_skills", [])),
            "preferred_skills": ", ".join(state.get("preferred_skills", [])),
            "experience_min": state.get("experience_min", 0),
            "experience_max": state.get("experience_max", 10),
            "domain_type": state.get("domain_type", "software_engineering"),
            "parsed_resume": json.dumps(parsed_resume, indent=2),
            "github_analysis": json.dumps(github_analysis, indent=2),
        })
        raw = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()

        try:
            analysis = json.loads(raw)
        except json.JSONDecodeError:
            state["scoring_error"] = "Failed to parse scorer output"
            return state

        # Use GitHub score from analyzer if LLM didn't override
        if github_analysis.get("github_activity_score"):
            analysis["github_activity_score"] = github_analysis["github_activity_score"]

        # Compute deterministic final score with domain-aware weights
        domain_type = state.get("domain_type", "software_engineering")
        weights = _get_weights_for_domain(domain_type)
        final_score = _compute_final_score(analysis, weights)
        decision = _determine_decision(final_score)

        state["candidate_scores"] = {
            "final_score": final_score,
            "skill_match_score": analysis.get("skill_match_score", 0),
            "experience_depth_score": analysis.get("experience_depth_score", 0),
            "project_quality_score": analysis.get("project_quality_score", 0),
            "github_activity_score": analysis.get("github_activity_score", 0),
            "domain_alignment_score": analysis.get("domain_alignment_score", 0),
            "communication_score": analysis.get("communication_score", 0),
            "decision": decision,
            "score_weights_used": weights,
        }

        state["candidate_analysis"] = {
            "skills_matched": analysis.get("skills_matched", []),
            "skills_missing": analysis.get("skills_missing", []),
            "red_flags": analysis.get("red_flags", []),
            "strengths": analysis.get("strengths", []),
            "weaknesses": analysis.get("weaknesses", []),
            "ai_reasoning": analysis.get("ai_reasoning", ""),
            "confidence": analysis.get("confidence", 0.7),
        }

        return state


async def candidate_scorer_node(state: dict) -> dict:
    agent = CandidateScorerAgent()
    return agent.score(state)
