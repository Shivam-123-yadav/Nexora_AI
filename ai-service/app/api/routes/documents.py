"""
Handles document ingestion + Q&A for the Django backend's apps.documents:
- POST /documents/{document_id}/index  — chunk + embed a newly uploaded file
- POST /documents/{document_id}/ask    — retrieve relevant chunks and answer
"""
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.dependencies import verify_internal_token
from app.core.config import get_settings
from app.providers.base.llm import LLMMessage
from app.rag.reranking import rerank
from app.rag.retrieval import index_document, search
from app.router.provider_router import route_chat

router = APIRouter(prefix="/documents", tags=["documents"], dependencies=[Depends(verify_internal_token)])


class IndexRequest(BaseModel):
    file_url: str
    file_type: str


class IndexResponse(BaseModel):
    chunks_indexed: int


class AskRequest(BaseModel):
    question: str
    file_url: str | None = None
    file_type: str | None = None


class AskResponse(BaseModel):
    answer: str


@router.post("/{document_id}/index", response_model=IndexResponse)
async def index(document_id: str, payload: IndexRequest):
    count = await index_document(document_id, payload.file_url, payload.file_type)
    return IndexResponse(chunks_indexed=count)


@router.post("/{document_id}/ask", response_model=AskResponse)
async def ask(document_id: str, payload: AskRequest):
    chunks = await search(document_id, payload.question, top_k=6)
    if not chunks and payload.file_url and payload.file_type:
        await index_document(document_id, payload.file_url, payload.file_type)
        chunks = await search(document_id, payload.question, top_k=6)
    chunks = rerank(payload.question, chunks, top_k=4)

    context_block = "\n\n---\n\n".join(chunks) if chunks else "(no indexed content found for this document)"
    messages = [
        LLMMessage(
            role="system",
            content="Answer the user's question using only the document context below. "
                    "If the answer isn't in the context, say so.",
        ),
        LLMMessage(role="user", content=f"Context:\n{context_block}\n\nQuestion: {payload.question}"),
    ]

    settings = get_settings()
    result = await route_chat(messages, preferred_provider=settings.DEFAULT_LLM_PROVIDER, model=None)
    return AskResponse(answer=result.text)
