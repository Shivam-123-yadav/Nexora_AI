from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass
class LLMMessage:
    role: str  # "system" | "user" | "assistant"
    content: str


@dataclass
class LLMResult:
    text: str
    model: str
    provider: str
    tokens_used: int = 0
    raw: dict = field(default_factory=dict)


class BaseLLMProvider(ABC):
    """Common interface every chat/completion provider must implement."""

    name: str = "base"

    @abstractmethod
    async def chat(self, messages: list[LLMMessage], model: str, **kwargs) -> LLMResult:
        """Send a chat-style completion request and return the generated text."""
        raise NotImplementedError

    async def is_healthy(self) -> bool:
        """Cheap reachability check; overridden by providers that support it."""
        return True
