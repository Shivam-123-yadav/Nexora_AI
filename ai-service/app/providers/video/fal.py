import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.video import BaseVideoProvider, VideoResult

DEFAULT_ENDPOINT = "https://fal.run/fal-ai/kling-video/v1.5/pro/text-to-video"


class FalVideoProvider(BaseVideoProvider):
    name = "fal"

    async def generate(self, prompt: str, duration_seconds: int = 5, **kwargs) -> VideoResult:
        settings = get_settings()
        if not settings.FAL_API_KEY:
            raise ProviderNotConfiguredError("FAL_API_KEY is not set.")

        endpoint = kwargs.get("endpoint", DEFAULT_ENDPOINT)
        headers = {"Authorization": f"Key {settings.FAL_API_KEY}"}
        payload = {"prompt": prompt, "duration": str(duration_seconds)}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(endpoint, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"fal.ai video request failed: {exc}") from exc

        data = resp.json()
        video_url = data.get("video", {}).get("url")
        status = "succeeded" if video_url else "processing"
        return VideoResult(job_id=data.get("request_id", ""), status=status, provider=self.name, video_url=video_url, raw=data)
