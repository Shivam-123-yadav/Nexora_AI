import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.audio import BaseAudioProvider, SpeechResult

API_URL = "https://api.murf.ai/v1/speech/generate"


class MurfProvider(BaseAudioProvider):
    name = "murf"

    async def text_to_speech(self, text: str, voice: str = "en-US-natalie", **kwargs) -> SpeechResult:
        settings = get_settings()
        if not settings.MURF_API_KEY:
            raise ProviderNotConfiguredError("MURF_API_KEY is not set.")

        headers = {"api-key": settings.MURF_API_KEY}
        payload = {"text": text, "voiceId": voice}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Murf request failed: {exc}") from exc

        data = resp.json()
        return SpeechResult(audio_url=data.get("audioFile", ""), provider=self.name, raw=data)
