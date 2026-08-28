import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.embeddings import BaseEmbeddingsProvider, EmbeddingResult

API_URL = "https://api.openai.com/v1/embeddings"


class OpenAIEmbeddingsProvider(BaseEmbeddingsProvider):
    name = "openai"

    async def embed(self, texts: list[str], model: str | None = None, **kwargs) -> EmbeddingResult:
        settings = get_settings()
        if not settings.OPENAI_API_KEY:
            raise ProviderNotConfiguredError("OPENAI_API_KEY is not set.")

        model = model or "text-embedding-3-small"
        payload = {"model": model, "input": texts}
        headers = {"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"OpenAI embeddings request failed: {exc}") from exc

        data = resp.json()
        vectors = [item["embedding"] for item in data.get("data", [])]
        return EmbeddingResult(vectors=vectors, provider=self.name, model=model, raw=data)
