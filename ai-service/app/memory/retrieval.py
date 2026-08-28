"""Builds the prompt-ready context block from stored memory for a thread."""
from .manager import get_memory


async def build_context_block(thread_id: str) -> str:
    memory = await get_memory(thread_id)
    parts = []
    if memory.get("summary"):
        parts.append(f"Conversation summary so far:\n{memory['summary']}")
    if memory.get("recent_turns"):
        turns = "\n".join(f"{t['role']}: {t['content']}" for t in memory["recent_turns"])
        parts.append(f"Recent turns:\n{turns}")
    return "\n\n".join(parts)
