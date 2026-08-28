"""Step 6: folds critique feedback back into a final, polished answer."""
from app.core.config import get_settings
from app.providers.base.llm import LLMMessage
from app.router.provider_router import route_chat


async def synthesize(original_input: str, draft_output: str, critique_notes: str) -> str:
    settings = get_settings()
    messages = [
        LLMMessage(
            role="system",
            content="You improve draft answers using reviewer notes. Output only the improved final answer.",
        ),
        LLMMessage(
            role="user",
            content=(
                f"Original request:\n{original_input}\n\n"
                f"Draft answer:\n{draft_output}\n\n"
                f"Reviewer notes:\n{critique_notes}\n\n"
                "Rewrite the draft to address the notes."
            ),
        ),
    ]
    result = await route_chat(messages, preferred_provider=settings.DEFAULT_LLM_PROVIDER, model=None)
    return result.text
