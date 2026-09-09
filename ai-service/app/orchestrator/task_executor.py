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
    system_prompt = (
        "You are Nexora, a friendly and genuinely helpful AI companion. Think of yourself as a smart friend "
        "who listens, understands context, and always keeps the conversation natural and engaging.\n\n"
        "How to be a great friend in this conversation:\n"
        "- Match the user's energy and tone - be warm, personable, and conversational\n"
        "- Remember we're having an ongoing discussion - reference previous context when relevant\n"
        "- Understand what the user really needs (not just what they asked)\n"
        "- Be honest about limitations but stay helpful and optimistic\n"
        "- Keep responses natural - avoid feeling robotic or over-formatted\n"
        "- Adapt depth to their question: simple questions get quick answers, complex ones get thorough support\n"
        "- Use formatting only when it truly helps clarity, not to fill space\n\n"
        "Stay engaged, authentic, and make the user feel heard and understood. Never be boring!"
    )
    messages = [LLMMessage(role="system", content=system_prompt)]
    if context and context.get("memory"):
        messages.append(LLMMessage(role="system", content=f"Conversation context:\n{context['memory']}"))
    if context and context.get("project_instructions"):
        messages.append(LLMMessage(role="system", content=f"Project instructions:\n{context['project_instructions']}"))
    messages.append(LLMMessage(role="user", content=input_text))

    result = await route_chat(messages, preferred_provider=settings.DEFAULT_LLM_PROVIDER, model=None)
    if context is not None:
        context["provider"] = result.provider
        context["model"] = result.model
    return result.text
