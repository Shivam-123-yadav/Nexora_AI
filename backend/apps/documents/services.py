import logging
import io
from pathlib import Path

import httpx
from django.conf import settings

from .models import Document

logger = logging.getLogger(__name__)


def extract_document(document: Document) -> tuple[str, dict]:
    """Extract UTF-8 text and safe processing metadata from an uploaded file."""
    suffix = Path(document.name).suffix.lower()
    with document.file.open("rb") as file_obj:
        raw = file_obj.read()

    if not raw:
        raise ValueError("The uploaded file is empty.")

    if suffix == ".txt":
        text = raw.decode("utf-8-sig").strip()
    elif suffix == ".csv":
        import csv

        rows = csv.reader(io.StringIO(raw.decode("utf-8-sig")))
        text = "\n".join("\t".join(row) for row in rows).strip()
    elif suffix == ".pdf":
        from pypdf import PdfReader

        reader = PdfReader(io.BytesIO(raw))
        text = "\n".join(page.extract_text() or "" for page in reader.pages).strip()
    elif suffix == ".docx":
        from docx import Document as WordDocument

        word_document = WordDocument(io.BytesIO(raw))
        paragraphs = [paragraph.text for paragraph in word_document.paragraphs]
        paragraphs.extend(cell.text for table in word_document.tables for row in table.rows for cell in row.cells)
        text = "\n".join(paragraphs).strip()
    elif suffix == ".xlsx":
        from openpyxl import load_workbook

        workbook = load_workbook(io.BytesIO(raw), read_only=True, data_only=True)
        rows = []
        for sheet in workbook.worksheets:
            rows.append(f"[{sheet.title}]")
            rows.extend("\t".join("" if value is None else str(value) for value in row) for row in sheet.iter_rows(values_only=True))
        text = "\n".join(rows).strip()
    else:
        raise ValueError("Unsupported document type.")

    if not text:
        raise ValueError("No readable text was found in the document.")

    import hashlib
    from django.utils import timezone

    return text, {
        "filename": Path(document.name).name,
        "type": document.type,
        "size_bytes": len(raw),
        "sha256": hashlib.sha256(raw).hexdigest(),
        "characters": len(text),
        "processed_at": timezone.now().isoformat(),
    }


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
