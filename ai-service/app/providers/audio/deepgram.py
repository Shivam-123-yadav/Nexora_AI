import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.audio import BaseAudioProvider, TranscriptionResult

API_URL = "https://api.deepgram.com/v1/listen"


class DeepgramProvider(BaseAudioProvider):
    name = "deepgram"

    async def transcribe(self, audio_url: str, **kwargs) -> TranscriptionResult:
        settings = get_settings()
        if not settings.DEEPGRAM_API_KEY:
            raise ProviderNotConfiguredError("DEEPGRAM_API_KEY is not set.")

        headers = {"Authorization": f"Token {settings.DEEPGRAM_API_KEY}", "Content-Type": "application/json"}
        payload = {"url": audio_url}
        params = {"model": kwargs.get("model", "nova-2"), "smart_format": "true"}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers, params=params)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Deepgram request failed: {exc}") from exc

        data = resp.json()
        text = data["results"]["channels"][0]["alternatives"][0]["transcript"]
        return TranscriptionResult(text=text, provider=self.name, raw=data)
