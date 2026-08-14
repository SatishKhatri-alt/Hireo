from langgraph.graph import StateGraph, END
from agent.nodes.resume_parser import resume_parser_node
from agent.nodes.github_analyzer import github_analyzer_node
from agent.nodes.candidate_scorer import candidate_scorer_node


def build_candidate_pipeline():
    graph = StateGraph(dict)
    graph.add_node("parse_resume", resume_parser_node)
    graph.add_node("analyze_github", github_analyzer_node)
    graph.add_node("score_candidate", candidate_scorer_node)

    graph.set_entry_point("parse_resume")
    graph.add_edge("parse_resume", "analyze_github")
    graph.add_edge("analyze_github", "score_candidate")
    graph.add_edge("score_candidate", END)

    return graph.compile()


candidate_pipeline = build_candidate_pipeline()


async def run_candidate_pipeline(state: dict) -> dict:
    try:
        result = await candidate_pipeline.ainvoke(state)
        return result
    except Exception as e:
        state["scoring_error"] = str(e)
        return state
