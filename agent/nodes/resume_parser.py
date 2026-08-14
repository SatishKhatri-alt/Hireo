import json
from langchain_groq import ChatGroq
from langchain_core.output_parsers import StrOutputParser
from dotenv import load_dotenv
from agent.prompts.job_prompts import RESUME_PARSER_PROMPT

load_dotenv()


class ResumeParserAgent:
    def __init__(self):
        self.model = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.1)
        self.chain = RESUME_PARSER_PROMPT | self.model | StrOutputParser()

    def parse(self, state: dict) -> dict:
        resume_text = state.get("resume_text", "")
        if not resume_text or len(resume_text.strip()) < 50:
            state["parsed_resume"] = {}
            return state

        raw = self.chain.invoke({"resume_text": resume_text})
        raw = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()

        try:
            state["parsed_resume"] = json.loads(raw)
        except json.JSONDecodeError:
            state["parsed_resume"] = {"raw_text": resume_text, "parse_error": True}

        return state


async def resume_parser_node(state: dict) -> dict:
    agent = ResumeParserAgent()
    return agent.parse(state)
