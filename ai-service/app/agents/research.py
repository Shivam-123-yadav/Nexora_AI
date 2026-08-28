from app.tools.web_search import web_search

from .base import Agent


class ResearchAgent(Agent):
    agent_id = "research"
    tools = ["web_search", "browser"]
    system_prompt = (
        "You are the Research Agent for Nexora AI. Given a question, use the supplied "
        "search results to produce a well-sourced, factual answer. Note any disagreement "
        "between sources and avoid speculation beyond what the sources support."
    )

    async def run(self, input_text: str, context: dict | None = None) -> str:
        results = await web_search(input_text, max_results=5)
        sources_block = "\n".join(f"- {r['title']}: {r['snippet']} ({r['url']})" for r in results)

        messages = self.build_messages(
            f"Question: {input_text}\n\nSearch results:\n{sources_block}\n\n"
            "Write a concise, well-sourced answer citing the sources above.",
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
