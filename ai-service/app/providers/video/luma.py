import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.video import BaseVideoProvider, VideoResult

BASE_URL = "https://api.lumalabs.ai/dream-machine/v1"


class LumaProvider(BaseVideoProvider):
    name = "luma"

    async def generate(self, prompt: str, duration_seconds: int = 5, **kwargs) -> VideoResult:
        settings = get_settings()
        if not settings.LUMA_API_KEY:
            raise ProviderNotConfiguredError("LUMA_API_KEY is not set.")

        headers = {"Authorization": f"Bearer {settings.LUMA_API_KEY}"}
        payload = {"prompt": prompt}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(f"{BASE_URL}/generations", json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Luma request failed: {exc}") from exc

        data = resp.json()
        return VideoResult(job_id=data.get("id", ""), status="processing", provider=self.name, raw=data)

    async def check_status(self, job_id: str) -> VideoResult:
        settings = get_settings()
        headers = {"Authorization": f"Bearer {settings.LUMA_API_KEY}"}

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.get(f"{BASE_URL}/generations/{job_id}", headers=headers)
            resp.raise_for_status()
            data = resp.json()

        state = data.get("state", "processing")
        video_url = data.get("assets", {}).get("video")
        return VideoResult(job_id=job_id, status=state, provider=self.name, video_url=video_url, raw=data)
