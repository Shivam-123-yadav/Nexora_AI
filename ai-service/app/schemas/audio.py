from pydantic import BaseModel


class SpeechRequest(BaseModel):
    text: str
    voice: str = "default"
    provider: str | None = None


class SpeechResponse(BaseModel):
    audio_url: str
    provider: str


class TranscriptionRequest(BaseModel):
    audio_url: str
    provider: str | None = None


class TranscriptionResponse(BaseModel):
    text: str
    provider: str
