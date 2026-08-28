import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.video import BaseVideoProvider, VideoResult

PREDICTIONS_URL = "https://api.replicate.com/v1/predictions"
DEFAULT_MODEL_VERSION = "minimax/video-01"


class ReplicateVideoProvider(BaseVideoProvider):
    name = "replicate"

    async def generate(self, prompt: str, duration_seconds: int = 5, **kwargs) -> VideoResult:
        settings = get_settings()
        if not settings.REPLICATE_API_KEY:
            raise ProviderNotConfiguredError("REPLICATE_API_KEY is not set.")

        model = kwargs.get("model", DEFAULT_MODEL_VERSION)
        headers = {"Authorization": f"Bearer {settings.REPLICATE_API_KEY}"}
        payload = {"version": model, "input": {"prompt": prompt}}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(PREDICTIONS_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Replicate video request failed: {exc}") from exc

        data = resp.json()
        return VideoResult(job_id=data.get("id", ""), status=data.get("status", "processing"), provider=self.name, raw=data)

    async def check_status(self, job_id: str) -> VideoResult:
        settings = get_settings()
        headers = {"Authorization": f"Bearer {settings.REPLICATE_API_KEY}"}

        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.get(f"{PREDICTIONS_URL}/{job_id}", headers=headers)
            resp.raise_for_status()
            data = resp.json()

        output = data.get("output")
        video_url = output if isinstance(output, str) else (output[0] if output else None)
        return VideoResult(job_id=job_id, status=data.get("status", "processing"), provider=self.name, video_url=video_url, raw=data)
