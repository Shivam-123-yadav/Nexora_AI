import logging

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=3)
def process_document_task(self, document_id: str):
    from .models import Document
    from .services import extract_document

    try:
        document = Document.objects.get(id=document_id)
        if document.status == "Ready" and document.extracted_text:
            return
        text, metadata = extract_document(document)
        document.extracted_text = text
        document.metadata = metadata
        document.status = "Ready"
        document.save(update_fields=["extracted_text", "metadata", "status"])
    except Document.DoesNotExist:
        logger.warning("process_document_task: document not found")
    except Exception as exc:  # noqa: BLE001
        if self.request.retries < self.max_retries:
            document.status = "Processing"
            document.save(update_fields=["status"])
            raise self.retry(exc=exc, countdown=10)
        document.status = "Failed"
        document.metadata = {"error": "Document processing failed."}
        document.save(update_fields=["status", "metadata"])
        logger.warning("process_document_task failed (%s)", type(exc).__name__)
