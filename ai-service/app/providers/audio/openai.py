import base64

import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.audio import BaseAudioProvider, SpeechResult, TranscriptionResult

TTS_URL = "https://api.openai.com/v1/audio/speech"
STT_URL = "https://api.openai.com/v1/audio/transcriptions"


class OpenAIAudioProvider(BaseAudioProvider):
    name = "openai"

    async def text_to_speech(self, text: str, voice: str = "alloy", **kwargs) -> SpeechResult:
        settings = get_settings()
        if not settings.OPENAI_API_KEY:
            raise ProviderNotConfiguredError("OPENAI_API_KEY is not set.")

        payload = {"model": kwargs.get("model", "tts-1"), "input": text, "voice": voice}
        headers = {"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(TTS_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"OpenAI TTS request failed: {exc}") from exc

        audio_b64 = base64.b64encode(resp.content).decode()
        return SpeechResult(audio_url=f"data:audio/mpeg;base64,{audio_b64}", provider=self.name)

    async def transcribe(self, audio_url: str, **kwargs) -> TranscriptionResult:
        settings = get_settings()
        if not settings.OPENAI_API_KEY:
            raise ProviderNotConfiguredError("OPENAI_API_KEY is not set.")

        headers = {"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                audio_bytes = (await client.get(audio_url)).content
                files = {"file": ("audio.mp3", audio_bytes), "model": (None, kwargs.get("model", "whisper-1"))}
                resp = await client.post(STT_URL, headers=headers, files=files)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"OpenAI transcription failed: {exc}") from exc

        data = resp.json()
        return TranscriptionResult(text=data.get("text", ""), provider=self.name, raw=data)
