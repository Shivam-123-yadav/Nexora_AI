import asyncio

import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.audio import BaseAudioProvider, TranscriptionResult

BASE_URL = "https://api.assemblyai.com/v2"


class AssemblyAIProvider(BaseAudioProvider):
    name = "assemblyai"

    async def transcribe(self, audio_url: str, **kwargs) -> TranscriptionResult:
        settings = get_settings()
        if not settings.ASSEMBLYAI_API_KEY:
            raise ProviderNotConfiguredError("ASSEMBLYAI_API_KEY is not set.")

        headers = {"authorization": settings.ASSEMBLYAI_API_KEY}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                submit = await client.post(f"{BASE_URL}/transcript", json={"audio_url": audio_url}, headers=headers)
                submit.raise_for_status()
                transcript_id = submit.json()["id"]

                data = {}
                for _ in range(30):
                    await asyncio.sleep(2)
                    poll = await client.get(f"{BASE_URL}/transcript/{transcript_id}", headers=headers)
                    poll.raise_for_status()
                    data = poll.json()
                    if data["status"] in ("completed", "error"):
                        break
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"AssemblyAI request failed: {exc}") from exc

        return TranscriptionResult(text=data.get("text", ""), provider=self.name, raw=data)
