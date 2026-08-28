import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.search import BaseSearchProvider, SearchResult, SearchResultItem

API_URL = "https://api.search.brave.com/res/v1/web/search"


class BraveSearchProvider(BaseSearchProvider):
    name = "brave"

    async def search(self, query: str, max_results: int = 5, **kwargs) -> SearchResult:
        settings = get_settings()
        if not settings.BRAVE_API_KEY:
            raise ProviderNotConfiguredError("BRAVE_API_KEY is not set.")

        headers = {"X-Subscription-Token": settings.BRAVE_API_KEY, "Accept": "application/json"}
        params = {"q": query, "count": max_results}

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                resp = await client.get(API_URL, headers=headers, params=params)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Brave search request failed: {exc}") from exc

        data = resp.json()
        items = [
            SearchResultItem(title=r.get("title", ""), url=r.get("url", ""), snippet=r.get("description", ""))
            for r in data.get("web", {}).get("results", [])
        ]
        return SearchResult(items=items, provider=self.name, raw=data)
