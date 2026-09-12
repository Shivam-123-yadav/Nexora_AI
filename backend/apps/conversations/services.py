"""
Conversation orchestration: persists user messages, then delegates the
actual generation to the FastAPI ai-service and stores the assistant's
reply as a second ChatMessage.
"""
import logging

import httpx
from django.conf import settings
from common.exceptions import GenerationFailedError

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

    When a document is attached, we fire off an index request without blocking,
    allowing the ask endpoint to handle indexing and content retrieval efficiently.
    """
    try:
        if document:
            file_url = (
                f"{settings.DOCUMENT_MEDIA_BASE_URL.rstrip('/')}{document.file.url}"
                if document.file
                else None
            )
            # Fire off indexing in the background without blocking the response
            if file_url and document.type:
                try:
                    index_url = f"{settings.AI_SERVICE_BASE_URL}/api/v1/documents/{document.id}/index"
                    # Use short timeout for background indexing - don't wait for completion
                    httpx.post(
                        index_url,
                        json={"file_url": file_url, "file_type": document.type},
                        headers={"Authorization": f"Bearer {settings.AI_SERVICE_API_KEY}"},
                        timeout=3.0,  # Quick fire-and-forget
                    )
                except Exception as exc:
                    # Non-blocking, so just debug log
                    logger.debug("background indexing for %s: %s", document.id, exc)

            url = f"{settings.AI_SERVICE_BASE_URL}/api/v1/documents/{document.id}/ask"
            payload = {
                "question": content,
                "file_url": file_url,
                "file_type": document.type,
                "project_instructions": thread.project.instructions if thread.project else None,
            }
            # Ask endpoint handles the indexing and retrieval
            timeout = 30.0
        else:
            url = f"{settings.AI_SERVICE_BASE_URL}/api/v1/chat"
            payload = {
                "thread_id": str(thread.id),
                "message": content,
                "project_instructions": thread.project.instructions if thread.project else None,
            }
            timeout = 30.0
            
        response = httpx.post(
            url,
            json=payload,
            headers={"Authorization": f"Bearer {settings.AI_SERVICE_API_KEY}"},
            timeout=timeout,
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
        raise GenerationFailedError() from exc


def append_assistant_reply(
    thread: ChatThread, content: str, agent: str | None = None, document: Document | None = None
) -> ChatMessage:
    reply, provider = request_ai_reply(thread, content, document=document)
    return ChatMessage.objects.create(thread=thread, role="assistant", content=reply, agent=agent or provider)
