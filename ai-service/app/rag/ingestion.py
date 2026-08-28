"""
Extracts raw text from an uploaded document (PDF/DOCX/CSV/XLSX/TXT),
matching the file types accepted by the Django backend's documents app.
"""
import io
import logging

import httpx
import pandas as pd
from docx import Document as DocxDocument
from pypdf import PdfReader

logger = logging.getLogger(__name__)


async def extract_text(file_url: str, file_type: str) -> str:
    async with httpx.AsyncClient(timeout=60.0) as client:
        resp = await client.get(file_url)
        resp.raise_for_status()
        content = resp.content

    file_type = file_type.upper()
    try:
        if file_type == "PDF":
            reader = PdfReader(io.BytesIO(content))
            return "\n".join(page.extract_text() or "" for page in reader.pages)
        if file_type == "DOCX":
            doc = DocxDocument(io.BytesIO(content))
            return "\n".join(p.text for p in doc.paragraphs)
        if file_type in ("CSV", "XLSX"):
            df = pd.read_csv(io.BytesIO(content)) if file_type == "CSV" else pd.read_excel(io.BytesIO(content))
            return df.to_string(index=False)
        if file_type == "TXT":
            return content.decode("utf-8", errors="ignore")
    except Exception:
        logger.exception("Failed to extract text from %s document", file_type)
        return ""

    logger.warning("Unsupported document type for ingestion: %s", file_type)
    return ""
