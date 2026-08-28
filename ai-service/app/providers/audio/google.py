import base64

import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.audio import BaseAudioProvider, SpeechResult, TranscriptionResult

TTS_URL = "https://texttospeech.googleapis.com/v1/text:synthesize"
STT_URL = "https://speech.googleapis.com/v1/speech:recognize"


class GoogleAudioProvider(BaseAudioProvider):
    name = "google"

    async def text_to_speech(self, text: str, voice: str = "en-US-Neural2-C", **kwargs) -> SpeechResult:
        settings = get_settings()
        if not settings.GEMINI_API_KEY:
            raise ProviderNotConfiguredError("GEMINI_API_KEY is not set (used for Google Cloud TTS auth).")

        payload = {
            "input": {"text": text},
            "voice": {"languageCode": "en-US", "name": voice},
            "audioConfig": {"audioEncoding": "MP3"},
        }
        params = {"key": settings.GEMINI_API_KEY}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(TTS_URL, json=payload, params=params)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Google TTS request failed: {exc}") from exc

        data = resp.json()
        audio_b64 = data.get("audioContent", "")
        return SpeechResult(audio_url=f"data:audio/mpeg;base64,{audio_b64}", provider=self.name, raw=data)

    async def transcribe(self, audio_url: str, **kwargs) -> TranscriptionResult:
        settings = get_settings()
        if not settings.GEMINI_API_KEY:
            raise ProviderNotConfiguredError("GEMINI_API_KEY is not set.")

        async with httpx.AsyncClient(timeout=120.0) as client:
            audio_bytes = (await client.get(audio_url)).content
            audio_b64 = base64.b64encode(audio_bytes).decode()
            payload = {"config": {"languageCode": "en-US"}, "audio": {"content": audio_b64}}
            params = {"key": settings.GEMINI_API_KEY}
            try:
                resp = await client.post(STT_URL, json=payload, params=params)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Google STT request failed: {exc}") from exc

        data = resp.json()
        text = " ".join(r["alternatives"][0]["transcript"] for r in data.get("results", []))
        return TranscriptionResult(text=text, provider=self.name, raw=data)
