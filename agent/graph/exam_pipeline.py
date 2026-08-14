from langgraph.graph import StateGraph, END
from agent.nodes.question_generator import (
    exam_blueprint_node,
    question_generator_node,
)


def build_exam_setup_pipeline():
    """Pipeline: generate blueprint -> generate questions for current level."""
    graph = StateGraph(dict)
    graph.add_node("generate_blueprint", exam_blueprint_node)
    graph.add_node("generate_questions", question_generator_node)

    graph.set_entry_point("generate_blueprint")
    graph.add_edge("generate_blueprint", "generate_questions")
    graph.add_edge("generate_questions", END)

    return graph.compile()


exam_setup_pipeline = build_exam_setup_pipeline()


async def run_exam_setup(state: dict) -> dict:
    """Run full exam setup: blueprint + first level questions."""
    try:
        result = await exam_setup_pipeline.ainvoke(state)
        return result
    except Exception as e:
        state["error"] = str(e)
        return state


async def run_level_questions(
    blueprint: dict,
    level: str,
    role_title: str,
    domain_type: str,
    required_skills: list,
) -> dict:
    """Generate questions for a specific level using existing blueprint."""
    state = {
        "exam_blueprint": blueprint,
        "current_level": level,
        "role_title": role_title,
        "domain_type": domain_type,
        "required_skills": required_skills,
    }
    result = await question_generator_node(state)
    return result
