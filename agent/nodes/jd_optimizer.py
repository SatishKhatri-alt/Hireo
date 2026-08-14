from langchain_groq import ChatGroq
from langchain_core.output_parsers import StrOutputParser
from dotenv import load_dotenv
from agent.prompts.job_prompts import JD_OPTIMIZER_PROMPT

load_dotenv()


class JDOptimizerAgent:
    def __init__(self):
        self.model = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.4)
        self.chain = JD_OPTIMIZER_PROMPT | self.model | StrOutputParser()

    def optimize(self, state: dict) -> dict:
        optimized = self.chain.invoke({
            "role_title": state["role_title"],
            "company_name": state["company_name"],
            "required_skills": ", ".join(state.get("required_skills", [])),
            "experience_min": state["experience_min"],
            "experience_max": state["experience_max"],
            "work_mode": state.get("work_mode", "remote"),
            "raw_jd": state["raw_jd"],
        })
        state["optimized_jd"] = optimized.strip()
        return state


async def jd_optimizer_node(state: dict) -> dict:
    agent = JDOptimizerAgent()
    return agent.optimize(state)
