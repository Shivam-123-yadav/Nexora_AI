import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.embeddings import BaseEmbeddingsProvider, EmbeddingResult


class GoogleEmbeddingsProvider(BaseEmbeddingsProvider):
    name = "google"

    async def embed(self, texts: list[str], model: str | None = None, **kwargs) -> EmbeddingResult:
        settings = get_settings()
        if not settings.GEMINI_API_KEY:
            raise ProviderNotConfiguredError("GEMINI_API_KEY is not set.")

        model = model or "text-embedding-004"
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:batchEmbedContents"
        params = {"key": settings.GEMINI_API_KEY}
        payload = {
            "requests": [{"model": f"models/{model}", "content": {"parts": [{"text": t}]}} for t in texts]
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(url, json=payload, params=params)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Google embeddings request failed: {exc}") from exc

        data = resp.json()
        vectors = [e["values"] for e in data.get("embeddings", [])]
        return EmbeddingResult(vectors=vectors, provider=self.name, model=model, raw=data)
