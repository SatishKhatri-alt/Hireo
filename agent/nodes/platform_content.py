from langchain_groq import ChatGroq
from langchain_core.output_parsers import StrOutputParser
from dotenv import load_dotenv
from agent.prompts.job_prompts import PLATFORM_CONTENT_PROMPT

load_dotenv()


class PlatformContentAgent:
    def __init__(self):
        self.model = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.7)
        self.chain = PLATFORM_CONTENT_PROMPT | self.model | StrOutputParser()

    def generate(self, state: dict) -> dict:
        platforms = state.get("platforms", [])
        posting_config = state.get("posting_config", {})
        platform_settings = posting_config.get("platform_settings", {})
        platform_posts = {}

        salary_range = ""
        if state.get("salary_min") and state.get("salary_max"):
            salary_range = f"${state['salary_min']:,} - ${state['salary_max']:,}"

        for platform in platforms:
            settings = platform_settings.get(platform, {})
            content = self.chain.invoke({
                "platform": platform,
                "tone": settings.get("tone", "professional"),
                "include_salary": "Yes" if settings.get("include_salary", False) else "No",
                "salary_range": salary_range or "Not disclosed",
                "role_title": state["role_title"],
                "company_name": state["company_name"],
                "required_skills": ", ".join(state.get("required_skills", [])),
                "experience_min": state["experience_min"],
                "experience_max": state["experience_max"],
                "work_mode": state.get("work_mode", "remote"),
                "location": state.get("location") or "Remote",
                "optimized_jd": state.get("optimized_jd", state.get("raw_jd", "")),
                "application_form_url": state.get("application_form_url", ""),
                "job_id": state.get("job_id", ""),
            })
            platform_posts[platform] = content.strip()

        state["platform_posts"] = platform_posts
        return state


async def platform_content_node(state: dict) -> dict:
    agent = PlatformContentAgent()
    return agent.generate(state)
