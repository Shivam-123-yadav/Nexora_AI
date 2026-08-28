"""
Nexora Memory: keeps a lightweight rolling summary + recent turns per
thread, so agents/orchestrator calls stay within context limits without
losing earlier decisions made in a long-running conversation.
"""
from . import storage

MAX_RECENT_TURNS = 20


def _key(thread_id: str) -> str:
    return f"memory:thread:{thread_id}"


async def append_turn(thread_id: str, role: str, content: str) -> None:
    state = await storage.get_value(_key(thread_id)) or {"summary": "", "recent_turns": []}
    state["recent_turns"].append({"role": role, "content": content})
    state["recent_turns"] = state["recent_turns"][-MAX_RECENT_TURNS:]
    await storage.set_value(_key(thread_id), state)


async def get_memory(thread_id: str) -> dict:
    return await storage.get_value(_key(thread_id)) or {"summary": "", "recent_turns": []}


async def set_summary(thread_id: str, summary: str) -> None:
    state = await storage.get_value(_key(thread_id)) or {"summary": "", "recent_turns": []}
    state["summary"] = summary
    await storage.set_value(_key(thread_id), state)


async def clear(thread_id: str) -> None:
    await storage.delete_value(_key(thread_id))
