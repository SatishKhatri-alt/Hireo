from langgraph.graph import StateGraph, END
from agent.nodes.jd_optimizer import jd_optimizer_node
from agent.nodes.platform_content import platform_content_node


def build_job_pipeline():
    graph = StateGraph(dict)
    graph.add_node("optimize_jd", jd_optimizer_node)
    graph.add_node("generate_platform_content", platform_content_node)

    graph.set_entry_point("optimize_jd")
    graph.add_edge("optimize_jd", "generate_platform_content")
    graph.add_edge("generate_platform_content", END)

    return graph.compile()


job_pipeline = build_job_pipeline()


async def run_job_pipeline(state: dict) -> dict:
    try:
        result = await job_pipeline.ainvoke(state)
        return result
    except Exception as e:
        state["error"] = str(e)
        return state
