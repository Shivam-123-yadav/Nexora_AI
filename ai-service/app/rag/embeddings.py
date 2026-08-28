"""Thin wrapper around app.providers.registry for embedding chunks during ingestion."""
from app.core.config import get_settings
from app.providers.registry import get_embeddings_provider


async def embed_chunks(chunks: list[str]) -> list[list[float]]:
    settings = get_settings()
    provider = get_embeddings_provider(settings.DEFAULT_EMBEDDINGS_PROVIDER)
    result = await provider.embed(chunks)
    return result.vectors
