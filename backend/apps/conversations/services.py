"""
Conversation orchestration: persists user messages, then delegates the
actual generation to the FastAPI ai-service and stores the assistant's
reply as a second ChatMessage.
"""
import logging

import httpx
from django.conf import settings

from .models import ChatMessage, ChatThread
from apps.documents.models import Document

logger = logging.getLogger(__name__)


def append_user_message(thread: ChatThread, content: str) -> ChatMessage:
    return ChatMessage.objects.create(thread=thread, role="user", content=content)


def request_ai_reply(thread: ChatThread, content: str, document: Document | None = None) -> tuple[str, str | None]:
    """
    Calls the FastAPI ai-service's orchestrator (`/chat`) to generate a reply.
    Falls back to a canned response if the service is unreachable, so the
    Django API stays usable during local development without ai-service running.
    """
    try:
        if document:
            url = f"{settings.AI_SERVICE_BASE_URL}/api/v1/documents/{document.id}/ask"
            payload = {
                "question": content,
                "file_url": (
                    f"{settings.DOCUMENT_MEDIA_BASE_URL.rstrip('/')}{document.file.url}"
                    if document.file
                    else None
                ),
                "file_type": document.type,
            }
        else:
            url = f"{settings.AI_SERVICE_BASE_URL}/api/v1/chat"
            payload = {"thread_id": str(thread.id), "message": content}
        response = httpx.post(
            url,
            json=payload,
            headers={"Authorization": f"Bearer {settings.AI_SERVICE_API_KEY}"},
            timeout=120.0 if document else 30.0,
        )
        response.raise_for_status()
        body = response.json()
        reply = body.get("answer", body.get("reply", ""))
        provider = body.get("provider")
        model = body.get("model")
        source = f"{provider} · {model}" if provider and model else None
        return reply, source
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("ai-service unreachable, using fallback reply: %s", exc)
        return "The AI engine is currently unavailable. Please try again shortly.", None


def append_assistant_reply(
    thread: ChatThread, content: str, agent: str | None = None, document: Document | None = None
) -> ChatMessage:
    reply, provider = request_ai_reply(thread, content, document=document)
    return ChatMessage.objects.create(thread=thread, role="assistant", content=reply, agent=agent or provider)
