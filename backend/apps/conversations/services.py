"""
Conversation orchestration: persists user messages, then delegates the
actual generation to the FastAPI ai-service and stores the assistant's
reply as a second ChatMessage.
"""
import logging
import time

import httpx
from django.conf import settings
from common.exceptions import GenerationFailedError

from .models import ChatMessage, ChatThread
from apps.documents.models import Document
from apps.ai_usage.services import record_usage

logger = logging.getLogger(__name__)
CHAT_HISTORY_LIMIT = 20


def _record_chat_usage(**kwargs) -> None:
    try:
        record_usage(**kwargs)
    except Exception as exc:  # noqa: BLE001
        logger.warning("chat usage logging failed (%s)", type(exc).__name__)


def append_user_message(thread: ChatThread, content: str) -> ChatMessage:
    return ChatMessage.objects.create(thread=thread, role="user", content=content)


def recent_chat_history(thread: ChatThread) -> list[dict[str, str]]:
    messages = list(thread.messages.order_by("created_at"))[-CHAT_HISTORY_LIMIT:]
    return [{"role": message.role, "content": message.content} for message in messages]


def request_ai_reply(
    thread: ChatThread,
    content: str,
    document: Document | None = None,
    *,
    user=None,
    request_id: str = "",
    cost_credits: int = 0,
    history: list[dict[str, str]] | None = None,
) -> tuple[str, str | None]:
    """
    Calls the FastAPI ai-service's orchestrator (`/chat`) to generate a reply.
    Falls back to a canned response if the service is unreachable, so the
    Django API stays usable during local development without ai-service running.

    When a document is attached, we fire off an index request without blocking,
    allowing the ask endpoint to handle indexing and content retrieval efficiently.
    """
    started_at = time.monotonic()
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
                "history": history if history is not None else recent_chat_history(thread),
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
        if user is not None:
            _record_chat_usage(
                user=user,
                feature="chat",
                provider=provider or "unknown",
                model=model or "unknown",
                status="succeeded",
                tokens_used=body.get("tokens_used", 0),
                cost_credits=cost_credits,
                request_id=request_id,
                duration_ms=int((time.monotonic() - started_at) * 1000),
            )
        return reply, source
    except (httpx.HTTPError, OSError, TimeoutError, ValueError) as exc:
        if user is not None:
            _record_chat_usage(
                user=user,
                feature="chat",
                provider="unknown",
                model="unknown",
                status="failed",
                cost_credits=cost_credits,
                request_id=request_id,
                duration_ms=int((time.monotonic() - started_at) * 1000),
            )
        logger.warning("ai-service chat request failed (%s)", type(exc).__name__)
        raise GenerationFailedError() from exc


def append_assistant_reply(
    thread: ChatThread,
    content: str,
    agent: str | None = None,
    document: Document | None = None,
    *,
    user=None,
    request_id: str = "",
    cost_credits: int = 0,
    history: list[dict[str, str]] | None = None,
) -> ChatMessage:
    reply, provider = request_ai_reply(
        thread,
        content,
        document=document,
        user=user,
        request_id=request_id,
        cost_credits=cost_credits,
        history=history,
    )
    return ChatMessage.objects.create(thread=thread, role="assistant", content=reply, agent=agent or provider)
