from fastapi import APIRouter, Depends

from app.api.dependencies import verify_internal_token
from app.schemas.chat import ChatRequest, ChatResponse
from app.services.chat_service import handle_chat

router = APIRouter(prefix="/chat", tags=["chat"], dependencies=[Depends(verify_internal_token)])


@router.post("", response_model=ChatResponse)
async def chat(payload: ChatRequest):
    """Called by Django's apps.conversations.services.request_ai_reply."""
    result = await handle_chat(
        payload.thread_id,
        payload.message,
        payload.project_instructions,
        history=payload.history,
    )
    return ChatResponse(
        reply=result["reply"],
        provider=result.get("provider", "unknown"),
        model=result.get("model", "auto"),
        tokens_used=0,
    )
