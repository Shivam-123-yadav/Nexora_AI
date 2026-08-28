import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.embeddings import BaseEmbeddingsProvider, EmbeddingResult

API_URL = "https://api.voyageai.com/v1/embeddings"


class VoyageEmbeddingsProvider(BaseEmbeddingsProvider):
    """Voyage AI — Anthropic's recommended embeddings partner."""

    name = "voyage"

    async def embed(self, texts: list[str], model: str | None = None, **kwargs) -> EmbeddingResult:
        settings = get_settings()
        if not settings.VOYAGE_API_KEY:
            raise ProviderNotConfiguredError("VOYAGE_API_KEY is not set.")

        model = model or "voyage-3"
        payload = {"model": model, "input": texts}
        headers = {"Authorization": f"Bearer {settings.VOYAGE_API_KEY}"}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Voyage request failed: {exc}") from exc

        data = resp.json()
        vectors = [item["embedding"] for item in data.get("data", [])]
        return EmbeddingResult(vectors=vectors, provider=self.name, model=model, raw=data)
