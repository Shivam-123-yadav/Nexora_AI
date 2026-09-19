from app.orchestrator.orchestrator import run as run_orchestrator

from .usage_service import log_usage


async def handle_chat(
    thread_id: str,
    message: str,
    project_instructions: str | None = None,
    history: list[dict] | None = None,
) -> dict:
    result = await run_orchestrator(thread_id, message, project_instructions, history=history)
    await log_usage(feature="chat", provider=result.get("agent_used") or "orchestrator", model="auto", tokens_used=0)
    return result
