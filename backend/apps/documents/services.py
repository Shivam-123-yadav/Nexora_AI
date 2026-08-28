import logging

import httpx
from django.conf import settings

from .models import Document

logger = logging.getLogger(__name__)


def process_document(document: Document) -> None:
    """Kick off async ingestion (see tasks.process_document_task)."""
    from .tasks import process_document_task

    process_document_task.delay(str(document.id))


def ask_question(document: Document, question: str) -> str:
    """Delegates Q&A over a document to the FastAPI ai-service's RAG pipeline."""
    try:
        response = httpx.post(
            f"{settings.AI_SERVICE_BASE_URL}/api/v1/documents/{document.id}/ask",
            json={
                "question": question,
                "file_url": (
                    f"{settings.DOCUMENT_MEDIA_BASE_URL.rstrip('/')}{document.file.url}"
                    if document.file
                    else None
                ),
                "file_type": document.type,
            },
            headers={"Authorization": f"Bearer {settings.AI_SERVICE_API_KEY}"},
            timeout=60.0,
        )
        response.raise_for_status()
        return response.json().get("answer", "")
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("ai-service unreachable for document Q&A: %s", exc)
        return "The document Q&A engine is currently unavailable. Please try again shortly."
