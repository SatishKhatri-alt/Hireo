from langchain_groq import ChatGroq
from langchain_core.output_parsers import StrOutputParser
from dotenv import load_dotenv
from agent.prompts.job_prompts import IMAGE_PROMPT_TEMPLATE

load_dotenv()


class ImageGeneratorAgent:
    """Generates image description prompts per platform. n8n uses these to generate actual images."""

    def __init__(self):
        self.model = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.8)
        self.chain = IMAGE_PROMPT_TEMPLATE | self.model | StrOutputParser()

    def generate(self, state: dict) -> dict:
        platforms = state.get("platforms", [])
        platform_images = {}

        for platform in platforms:
            prompt = self.chain.invoke({
                "platform": platform,
                "role_title": state["role_title"],
                "company_name": state["company_name"],
                "work_mode": state.get("work_mode", "remote"),
                "required_skills": ", ".join(state.get("required_skills", [])[:5]),
            })
            platform_images[platform] = prompt.strip()

        state["platform_images"] = platform_images
        return state


def image_generator_node(state: dict) -> dict:
    """Returns dict with platform_images: {platform: image_prompt_description}"""
    agent = ImageGeneratorAgent()
    return agent.generate(state)
