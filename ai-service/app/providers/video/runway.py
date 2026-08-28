import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.video import BaseVideoProvider, VideoResult

BASE_URL = "https://api.dev.runwayml.com/v1"


class RunwayProvider(BaseVideoProvider):
    name = "runway"

    async def generate(self, prompt: str, duration_seconds: int = 5, **kwargs) -> VideoResult:
        settings = get_settings()
        if not settings.RUNWAY_API_KEY:
            raise ProviderNotConfiguredError("RUNWAY_API_KEY is not set.")

        headers = {"Authorization": f"Bearer {settings.RUNWAY_API_KEY}", "X-Runway-Version": "2024-11-06"}
        payload = {"promptText": prompt, "duration": duration_seconds, "model": kwargs.get("model", "gen3a_turbo")}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(f"{BASE_URL}/text_to_video", json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Runway request failed: {exc}") from exc

        data = resp.json()
        return VideoResult(job_id=data.get("id", ""), status="processing", provider=self.name, raw=data)

    async def check_status(self, job_id: str) -> VideoResult:
        settings = get_settings()
        headers = {"Authorization": f"Bearer {settings.RUNWAY_API_KEY}", "X-Runway-Version": "2024-11-06"}

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.get(f"{BASE_URL}/tasks/{job_id}", headers=headers)
            resp.raise_for_status()
            data = resp.json()

        status = data.get("status", "processing").lower()
        video_url = (data.get("output") or [None])[0]
        return VideoResult(job_id=job_id, status=status, provider=self.name, video_url=video_url, raw=data)
