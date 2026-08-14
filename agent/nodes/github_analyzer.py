import json
import httpx
from langchain_groq import ChatGroq
from langchain_core.output_parsers import StrOutputParser
from dotenv import load_dotenv
from agent.prompts.job_prompts import GITHUB_ANALYSIS_PROMPT

load_dotenv()


def _fetch_github_data(github_url: str) -> dict:
    """Fetch public GitHub profile data via REST API."""
    if not github_url:
        return {}

    username = github_url.rstrip("/").split("/")[-1]
    try:
        with httpx.Client(timeout=10.0) as client:
            user_resp = client.get(f"https://api.github.com/users/{username}")
            repos_resp = client.get(f"https://api.github.com/users/{username}/repos?sort=updated&per_page=10")

            if user_resp.status_code != 200:
                return {"username": username, "error": "Profile not found"}

            user = user_resp.json()
            repos = repos_resp.json() if repos_resp.status_code == 200 else []

            return {
                "username": username,
                "public_repos": user.get("public_repos", 0),
                "followers": user.get("followers", 0),
                "bio": user.get("bio", ""),
                "repos": [
                    {
                        "name": r.get("name"),
                        "description": r.get("description", ""),
                        "language": r.get("language"),
                        "stars": r.get("stargazers_count", 0),
                        "forks": r.get("forks_count", 0),
                        "updated_at": r.get("updated_at", ""),
                        "has_wiki": r.get("has_wiki", False),
                        "topics": r.get("topics", []),
                    }
                    for r in repos[:10]
                ],
            }
    except Exception as e:
        return {"username": username, "error": str(e)}


class GitHubAnalyzerAgent:
    def __init__(self):
        self.model = ChatGroq(model="llama-3.3-70b-versatile", temperature=0.2)
        self.chain = GITHUB_ANALYSIS_PROMPT | self.model | StrOutputParser()

    def analyze(self, state: dict) -> dict:
        github_url = state.get("github_url", "")
        if not github_url:
            state["github_analysis"] = {"github_activity_score": 0, "summary": "No GitHub URL provided"}
            return state

        github_data = _fetch_github_data(github_url)

        raw = self.chain.invoke({
            "github_data": json.dumps(github_data, indent=2),
            "role_title": state.get("role_title", ""),
            "required_skills": ", ".join(state.get("required_skills", [])),
        })
        raw = raw.strip().removeprefix("```json").removeprefix("```").removesuffix("```").strip()

        try:
            state["github_analysis"] = json.loads(raw)
        except json.JSONDecodeError:
            state["github_analysis"] = {"github_activity_score": 30, "summary": raw[:200]}

        return state


async def github_analyzer_node(state: dict) -> dict:
    agent = GitHubAnalyzerAgent()
    return agent.analyze(state)
