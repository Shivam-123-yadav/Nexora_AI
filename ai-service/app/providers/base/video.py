from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass
class VideoResult:
    job_id: str
    status: str
    provider: str
    video_url: str | None = None
    raw: dict = field(default_factory=dict)


class BaseVideoProvider(ABC):
    name: str = "base"

    @abstractmethod
    async def generate(self, prompt: str, duration_seconds: int = 5, **kwargs) -> VideoResult:
        raise NotImplementedError

    async def check_status(self, job_id: str) -> VideoResult:
        raise NotImplementedError(f"{self.name} does not support status polling.")
