from abc import ABC, abstractmethod
from dataclasses import dataclass, field


@dataclass
class SpeechResult:
    audio_url: str
    provider: str
    raw: dict = field(default_factory=dict)


@dataclass
class TranscriptionResult:
    text: str
    provider: str
    raw: dict = field(default_factory=dict)


class BaseAudioProvider(ABC):
    name: str = "base"

    async def text_to_speech(self, text: str, voice: str = "default", **kwargs) -> SpeechResult:
        raise NotImplementedError(f"{self.name} does not support text-to-speech.")

    async def transcribe(self, audio_url: str, **kwargs) -> TranscriptionResult:
        raise NotImplementedError(f"{self.name} does not support transcription.")
