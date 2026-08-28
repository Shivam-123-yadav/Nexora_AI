import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.search import BaseSearchProvider, SearchResult, SearchResultItem

API_URL = "https://api.tavily.com/search"


class TavilySearchProvider(BaseSearchProvider):
    """Search tuned for LLM/agent consumption — the default research provider."""

    name = "tavily"

    async def search(self, query: str, max_results: int = 5, **kwargs) -> SearchResult:
        settings = get_settings()
        if not settings.TAVILY_API_KEY:
            raise ProviderNotConfiguredError("TAVILY_API_KEY is not set.")

        payload = {"api_key": settings.TAVILY_API_KEY, "query": query, "max_results": max_results}

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                resp = await client.post(API_URL, json=payload)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Tavily request failed: {exc}") from exc

        data = resp.json()
        items = [
            SearchResultItem(title=r.get("title", ""), url=r.get("url", ""), snippet=r.get("content", ""))
            for r in data.get("results", [])
        ]
        return SearchResult(items=items, provider=self.name, raw=data)
