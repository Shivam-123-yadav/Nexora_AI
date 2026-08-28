from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass
class ImageResult:
    urls: list[str]
    provider: str
    raw: dict = field(default_factory=dict)


class BaseImageProvider(ABC):
    name: str = "base"

    @abstractmethod
    async def generate(self, prompt: str, size: str = "1024x1024", n: int = 1, **kwargs) -> ImageResult:
        raise NotImplementedError

    async def edit(self, prompt: str, image_url: str, **kwargs) -> ImageResult:
        raise NotImplementedError(f"{self.name} does not support image editing.")
