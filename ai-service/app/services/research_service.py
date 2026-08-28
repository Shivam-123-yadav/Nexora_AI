from app.agents.research import ResearchAgent
from app.router.provider_router import route_search

from .usage_service import log_usage

_research_agent = ResearchAgent()


async def run_research(query: str, depth: str = "standard") -> dict:
    max_results = {"quick": 3, "standard": 5, "deep": 10}.get(depth, 5)
    search_result = await route_search(query, preferred_provider=None, max_results=max_results)
    summary = await _research_agent.run(query)

    await log_usage(feature="research", provider="research_agent", model="auto", tokens_used=0)
    return {
        "summary": summary,
        "sources": [{"name": i.title, "url": i.url} for i in search_result.items],
        "recommendation": "Verify time-sensitive facts against the linked sources before acting on them.",
    }
