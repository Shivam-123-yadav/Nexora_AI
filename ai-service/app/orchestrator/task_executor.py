"""Step 3: runs the chosen agent (or a plain routed chat turn) against the input."""
from app.agents.manager import agent_manager
from app.core.config import get_settings
from app.providers.base.llm import LLMMessage
from app.router.provider_router import route_chat

from .task_analyzer import TaskAnalysis


async def execute(input_text: str, analysis: TaskAnalysis, context: dict | None = None) -> str:
    if analysis.suggested_agent:
        return await agent_manager.run(analysis.suggested_agent, input_text, context)

    settings = get_settings()
    messages = [LLMMessage(role="system", content="You are Nexora AI, a helpful multi-model assistant.")]
    if context and context.get("memory"):
        messages.append(LLMMessage(role="system", content=f"Conversation context:\n{context['memory']}"))
    messages.append(LLMMessage(role="user", content=input_text))

    result = await route_chat(messages, preferred_provider=settings.DEFAULT_LLM_PROVIDER, model=None)
    if context is not None:
        context["provider"] = result.provider
        context["model"] = result.model
    return result.text
