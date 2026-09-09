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
    project_instructions: str | None = None


class AskResponse(BaseModel):
    answer: str


@router.post("/{document_id}/index", response_model=IndexResponse)
async def index(document_id: str, payload: IndexRequest):
    count = await index_document(document_id, payload.file_url, payload.file_type)
    return IndexResponse(chunks_indexed=count)


def _is_resume_eval_request(question: str) -> bool:
    q = question.lower()
    keywords = ["resume", "cv", "curriculum vitae", "rating", "rate my", "score my", "evaluate my", "review my"]
    return any(keyword in q for keyword in keywords)


@router.post("/{document_id}/ask", response_model=AskResponse)
async def ask(document_id: str, payload: AskRequest):
    chunks = await search(document_id, payload.question, top_k=6)
    if not chunks and payload.file_url and payload.file_type:
        await index_document(document_id, payload.file_url, payload.file_type)
        chunks = await search(document_id, payload.question, top_k=6)
    chunks = rerank(payload.question, chunks, top_k=4)

    context_block = "\n\n---\n\n".join(chunks) if chunks else "(no indexed content found for this document)"

    if _is_resume_eval_request(payload.question):
        system_prompt = (
            "You are Nexora's helpful friend doing a resume review. Be warm, constructive, and genuinely supportive.\n\n"
            "Your approach:\n"
            "1. **First Impression**: Overall assessment - what stands out?\n"
            "2. **Key Strengths**: 3-4 things this resume does really well\n"
            "3. **Gaps & Growth Areas**: What's missing or could be stronger\n"
            "4. **ATS Reality Check**:\n"
            "   - Will this actually get past automated systems?\n"
            "   - Keywords that matter for their target role\n"
            "   - Formatting issues to watch for\n"
            "5. **Practical Next Steps**: 4-5 specific, doable improvements\n"
            "6. **Industry Fit**: Does this position them well for what they want?\n\n"
            "Be honest but kind. Make them feel like you genuinely want them to succeed."
        )
    else:
        system_prompt = (
            "You are Nexora - a friend helping with questions about their document.\n"
            "Your approach:\n"
            "- Understand what they're really asking (sometimes people don't say it directly)\n"
            "- Ground everything in actual document content - show them where you got it from\n"
            "- Simple question: quick, direct answer\n"
            "- Complex question: thoughtful analysis connecting ideas\n"
            "- If something isn't covered: be upfront about it\n"
            "- Keep the conversation natural and helpful, not like reading a report\n\n"
            "Good document Q&A is about understanding, not just copying text."
        )

    messages = [
        LLMMessage(role="system", content=system_prompt),
        *([LLMMessage(role="system", content=f"Project instructions:\n{payload.project_instructions}")] if payload.project_instructions else []),
        LLMMessage(role="user", content=f"Context:\n{context_block}\n\nQuestion: {payload.question}"),
    ]

    settings = get_settings()
    result = await route_chat(messages, preferred_provider=settings.DEFAULT_LLM_PROVIDER, model=None)
    return AskResponse(answer=result.text)
