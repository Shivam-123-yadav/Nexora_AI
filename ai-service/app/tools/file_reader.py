"""Tool wrapper around app.rag.ingestion for agents that need to read an uploaded file."""
from app.rag.ingestion import extract_text


async def read_file(file_url: str, file_type: str) -> str:
    return await extract_text(file_url, file_type)
