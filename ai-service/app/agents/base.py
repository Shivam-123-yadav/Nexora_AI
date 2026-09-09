"""Base class every specialised agent (research, coding, writing, ...) implements."""
from abc import ABC, abstractmethod

from app.core.config import get_settings
from app.providers.base.llm import LLMMessage
from app.router.provider_router import route_chat


class Agent(ABC):
    agent_id: str
    system_prompt: str
    tools: list[str] = []

    async def run(self, input_text: str, context: dict | None = None) -> str:
        """Default implementation: build messages, ask the routed LLM. Subclasses
        that need tool calls (search, code execution, file reading) override this."""
        messages = self.build_messages(input_text, context or {})
        settings = get_settings()
        result = await route_chat(messages, preferred_provider=settings.DEFAULT_LLM_PROVIDER, model=None)
        if context is not None:
            context["provider"] = result.provider
            context["model"] = result.model
        return result.text

    def build_messages(self, input_text: str, context: dict) -> list[LLMMessage]:
        messages = [LLMMessage(role="system", content=self.system_prompt)]
        if context.get("memory"):
            messages.append(LLMMessage(role="system", content=f"Conversation context:\n{context['memory']}"))
        if context.get("project_instructions"):
            messages.append(LLMMessage(role="system", content=f"Project instructions:\n{context['project_instructions']}"))
        messages.append(LLMMessage(role="user", content=input_text))
        return messages
