import logging

import httpx
from django.conf import settings
from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3)
def process_document_task(self, document_id: str):
    """
    Sends the uploaded file to the AI-service RAG pipeline before marking it
    Ready, so document questions can use the document's actual contents.
    """
    from .models import Document

    try:
        document = Document.objects.get(id=document_id)
        file_url = f"{settings.DOCUMENT_MEDIA_BASE_URL.rstrip('/')}{document.file.url}"
        response = httpx.post(
            f"{settings.AI_SERVICE_BASE_URL}/api/v1/documents/{document.id}/index",
            json={"file_url": file_url, "file_type": document.type},
            headers={"Authorization": f"Bearer {settings.AI_SERVICE_API_KEY}"},
            timeout=120.0,
        )
        response.raise_for_status()
        if response.json().get("chunks_indexed", 0) < 1:
            raise RuntimeError(f"No text could be extracted from document {document.id}")
        document.status = "Ready"
        document.save(update_fields=["status"])
    except Document.DoesNotExist:
        logger.error("process_document_task: document %s not found", document_id)
    except Exception as exc:  # noqa: BLE001
        logger.exception("process_document_task failed for %s", document_id)
        try:
            document.status = "Failed"
            document.save(update_fields=["status"])
        except Exception:  # noqa: BLE001
            pass
        raise self.retry(exc=exc, countdown=10)
