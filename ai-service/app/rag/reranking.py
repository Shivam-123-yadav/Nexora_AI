"""
Lightweight lexical reranker (token-overlap scoring) applied on top of the
vector search results from retrieval.py, to nudge the most literally
relevant chunks to the front before they're stuffed into the prompt.
"""
import re


def _tokenize(text: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", text.lower()))


def rerank(query: str, chunks: list[str], top_k: int = 4) -> list[str]:
    query_tokens = _tokenize(query)
    if not query_tokens:
        return chunks[:top_k]

    scored = [(len(query_tokens & _tokenize(chunk)), chunk) for chunk in chunks]
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [chunk for _, chunk in scored[:top_k]]
