"""
In-memory vector store + cosine-similarity retrieval, keyed per document.
Good enough for small/medium document sets; swap for pgvector/Pinecone/
Qdrant in production by reimplementing `add_document` / `search`.
"""
import re

import numpy as np

from app.core.exceptions import AIServiceError

from .chunking import chunk_text
from .embeddings import embed_chunks
from .ingestion import extract_text

_INDEX: dict[str, dict] = {}  # document_id -> {"chunks": [...], "vectors": np.ndarray | None}


async def index_document(document_id: str, file_url: str, file_type: str) -> int:
    text = await extract_text(file_url, file_type)
    chunks = chunk_text(text)
    if not chunks:
        return 0

    try:
        vectors = await embed_chunks(chunks)
        vector_matrix = np.array(vectors)
    except AIServiceError:
        # Retrieval can still use keyword matching when embeddings are not configured.
        vector_matrix = None
    _INDEX[document_id] = {"chunks": chunks, "vectors": vector_matrix}
    return len(chunks)


async def search(document_id: str, query: str, top_k: int = 4) -> list[str]:
    entry = _INDEX.get(document_id)
    if not entry:
        return []

    if entry["vectors"] is None:
        return _keyword_search(entry["chunks"], query, top_k)

    try:
        query_vector = np.array((await embed_chunks([query]))[0])
    except AIServiceError:
        return _keyword_search(entry["chunks"], query, top_k)
    matrix = entry["vectors"]

    norms = np.linalg.norm(matrix, axis=1) * np.linalg.norm(query_vector)
    norms[norms == 0] = 1e-8
    scores = matrix @ query_vector / norms

    top_indices = np.argsort(scores)[::-1][:top_k]
    return [entry["chunks"][i] for i in top_indices]


def _keyword_search(chunks: list[str], query: str, top_k: int) -> list[str]:
    query_words = set(re.findall(r"\w+", query.lower()))
    ranked = sorted(
        chunks,
        key=lambda chunk: len(query_words & set(re.findall(r"\w+", chunk.lower()))),
        reverse=True,
    )
    return ranked[:top_k]
