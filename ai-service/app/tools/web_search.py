"""Tool wrapper around app.router.provider_router for agents that need live web search."""
from app.router.provider_router import route_search


async def web_search(query: str, max_results: int = 5, provider: str | None = None) -> list[dict]:
    result = await route_search(query, preferred_provider=provider, max_results=max_results)
    return [{"title": item.title, "url": item.url, "snippet": item.snippet} for item in result.items]
