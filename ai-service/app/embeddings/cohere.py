import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.embeddings import BaseEmbeddingsProvider, EmbeddingResult

API_URL = "https://api.cohere.com/v2/embed"


class CohereEmbeddingsProvider(BaseEmbeddingsProvider):
    name = "cohere"

    async def embed(self, texts: list[str], model: str | None = None, **kwargs) -> EmbeddingResult:
        settings = get_settings()
        if not settings.COHERE_API_KEY:
            raise ProviderNotConfiguredError("COHERE_API_KEY is not set.")

        model = model or "embed-english-v3.0"
        payload = {"model": model, "texts": texts, "input_type": kwargs.get("input_type", "search_document")}
        headers = {"Authorization": f"Bearer {settings.COHERE_API_KEY}"}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Cohere embeddings request failed: {exc}") from exc

        data = resp.json()
        vectors = data.get("embeddings", {}).get("float", [])
        return EmbeddingResult(vectors=vectors, provider=self.name, model=model, raw=data)
