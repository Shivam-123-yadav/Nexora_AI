import base64

import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.audio import BaseAudioProvider, SpeechResult

DEFAULT_VOICE_ID = "21m00Tcm4TlvDq8ikWAM"  # "Rachel"


class ElevenLabsProvider(BaseAudioProvider):
    name = "elevenlabs"

    async def text_to_speech(self, text: str, voice: str = "default", **kwargs) -> SpeechResult:
        settings = get_settings()
        if not settings.ELEVENLABS_API_KEY:
            raise ProviderNotConfiguredError("ELEVENLABS_API_KEY is not set.")

        voice_id = voice if voice != "default" else DEFAULT_VOICE_ID
        url = f"https://api.elevenlabs.io/v1/text-to-speech/{voice_id}"
        headers = {"xi-api-key": settings.ELEVENLABS_API_KEY}
        payload = {"text": text, "model_id": kwargs.get("model", "eleven_multilingual_v2")}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(url, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"ElevenLabs request failed: {exc}") from exc

        audio_b64 = base64.b64encode(resp.content).decode()
        return SpeechResult(audio_url=f"data:audio/mpeg;base64,{audio_b64}", provider=self.name)
