import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.search import BaseSearchProvider, SearchResult, SearchResultItem

API_URL = "https://serpapi.com/search"


class SerpAPISearchProvider(BaseSearchProvider):
    """Google SERP results via SerpAPI — useful for shopping/local/news verticals."""

    name = "serpapi"

    async def search(self, query: str, max_results: int = 5, **kwargs) -> SearchResult:
        settings = get_settings()
        if not settings.SERPAPI_API_KEY:
            raise ProviderNotConfiguredError("SERPAPI_API_KEY is not set.")

        params = {"q": query, "api_key": settings.SERPAPI_API_KEY, "num": max_results, "engine": "google"}

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                resp = await client.get(API_URL, params=params)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"SerpAPI request failed: {exc}") from exc

        data = resp.json()
        items = [
            SearchResultItem(title=r.get("title", ""), url=r.get("link", ""), snippet=r.get("snippet", ""))
            for r in data.get("organic_results", [])
        ]
        return SearchResult(items=items, provider=self.name, raw=data)
