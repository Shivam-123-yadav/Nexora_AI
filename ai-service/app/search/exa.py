import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.search import BaseSearchProvider, SearchResult, SearchResultItem

API_URL = "https://api.exa.ai/search"


class ExaSearchProvider(BaseSearchProvider):
    """Neural/semantic search — good for conceptual, non-keyword queries."""

    name = "exa"

    async def search(self, query: str, max_results: int = 5, **kwargs) -> SearchResult:
        settings = get_settings()
        if not settings.EXA_API_KEY:
            raise ProviderNotConfiguredError("EXA_API_KEY is not set.")

        headers = {"x-api-key": settings.EXA_API_KEY}
        payload = {"query": query, "numResults": max_results, "contents": {"text": True}}

        async with httpx.AsyncClient(timeout=30.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Exa request failed: {exc}") from exc

        data = resp.json()
        items = [
            SearchResultItem(title=r.get("title", ""), url=r.get("url", ""), snippet=(r.get("text", "") or "")[:300])
            for r in data.get("results", [])
        ]
        return SearchResult(items=items, provider=self.name, raw=data)
