import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.video import BaseVideoProvider, VideoResult

BASE_URL = "https://api.klingai.com/v1/videos/text2video"


class KlingProvider(BaseVideoProvider):
    name = "kling"

    async def generate(self, prompt: str, duration_seconds: int = 5, **kwargs) -> VideoResult:
        settings = get_settings()
        if not settings.KLING_API_KEY:
            raise ProviderNotConfiguredError("KLING_API_KEY is not set.")

        headers = {"Authorization": f"Bearer {settings.KLING_API_KEY}"}
        payload = {"prompt": prompt, "duration": str(duration_seconds)}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(BASE_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Kling request failed: {exc}") from exc

        data = resp.json()
        task_id = data.get("data", {}).get("task_id", "")
        return VideoResult(job_id=task_id, status="processing", provider=self.name, raw=data)

    async def check_status(self, job_id: str) -> VideoResult:
        settings = get_settings()
        headers = {"Authorization": f"Bearer {settings.KLING_API_KEY}"}

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.get(f"{BASE_URL}/{job_id}", headers=headers)
            resp.raise_for_status()
            data = resp.json()

        task = data.get("data", {})
        status = task.get("task_status", "processing").lower()
        videos = task.get("task_result", {}).get("videos", [])
        video_url = videos[0]["url"] if videos else None
        return VideoResult(job_id=job_id, status=status, provider=self.name, video_url=video_url, raw=data)
