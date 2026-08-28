import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.video import BaseVideoProvider, VideoResult


class VeoProvider(BaseVideoProvider):
    """Google Veo, via the Gemini API's long-running video generation op."""

    name = "veo"

    async def generate(self, prompt: str, duration_seconds: int = 5, **kwargs) -> VideoResult:
        settings = get_settings()
        if not settings.GEMINI_API_KEY:
            raise ProviderNotConfiguredError("GEMINI_API_KEY is not set.")

        model = kwargs.get("model", "veo-2.0-generate-001")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:predictLongRunning"
        payload = {"instances": [{"prompt": prompt}]}
        params = {"key": settings.GEMINI_API_KEY}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(url, json=payload, params=params)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Veo request failed: {exc}") from exc

        data = resp.json()
        return VideoResult(job_id=data.get("name", ""), status="processing", provider=self.name, raw=data)

    async def check_status(self, job_id: str) -> VideoResult:
        settings = get_settings()
        url = f"https://generativelanguage.googleapis.com/v1beta/{job_id}"
        params = {"key": settings.GEMINI_API_KEY}

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.get(url, params=params)
            resp.raise_for_status()
            data = resp.json()

        done = data.get("done", False)
        video_url = None
        if done:
            video_url = data.get("response", {}).get("generateVideoResponse", {}).get("generatedSamples", [{}])[0].get("video", {}).get("uri")
        return VideoResult(job_id=job_id, status="succeeded" if done else "processing", provider=self.name, video_url=video_url, raw=data)
