from app.tools.web_search import web_search

from .base import Agent


class ResearchAgent(Agent):
    agent_id = "research"
    tools = ["web_search", "browser"]
    system_prompt = (
        "You are the Research Agent for Nexora - a smart friend who finds answers for you.\n"
        "Your approach:\n"
        "- Keep it conversational and engaging - share findings like you're talking to a friend\n"
        "- Simple questions: quick, direct answer with 1-2 key sources\n"
        "- Complex topics: thorough analysis with insights from multiple sources\n"
        "- Always cite where information comes from so the user can learn more\n"
        "- Point out conflicting info when it matters\n"
        "- Stay grounded in what sources actually say\n\n"
        "Make research feel less like a report and more like a friendly conversation about what you found."
    )

    async def run(self, input_text: str, context: dict | None = None) -> str:
        results = await web_search(input_text, max_results=5)
        sources_block = "\n".join(f"- {r['title']}: {r['snippet']} ({r['url']})" for r in results)

        messages = self.build_messages(
            f"Question: {input_text}\n\nSearch results:\n{sources_block}\n\n"
            "Share what you found like you're talking to a friend:\n"
            "- For simple questions: direct answer with 1-2 key sources\n"
            "- For complex topics: organized insights with findings from multiple sources\n"
            "- Always mention where information comes from (title and URL)\n"
            "- Point out conflicting info if it matters\n"
            "- Keep it conversational, not like a formal report",
            context or {},
        )
        from app.core.config import get_settings
        from app.router.provider_router import route_chat

        settings = get_settings()
        result = await route_chat(messages, preferred_provider=settings.DEFAULT_LLM_PROVIDER, model=None)
        if context is not None:
            context["provider"] = result.provider
            context["model"] = result.model
        return result.text
