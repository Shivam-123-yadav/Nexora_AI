from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass
class EmbeddingResult:
    vectors: list[list[float]]
    provider: str
    model: str
    raw: dict = field(default_factory=dict)


class BaseEmbeddingsProvider(ABC):
    name: str = "base"

    @abstractmethod
    async def embed(self, texts: list[str], model: str | None = None, **kwargs) -> EmbeddingResult:
        raise NotImplementedError
