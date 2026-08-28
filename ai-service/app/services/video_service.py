from app.core.config import get_settings
from app.providers.registry import get_video_provider

from .usage_service import log_usage


async def generate_video(prompt: str, provider: str | None = None, duration_seconds: int = 5) -> dict:
    settings = get_settings()
    provider_name = provider or settings.DEFAULT_VIDEO_PROVIDER
    result = await get_video_provider(provider_name).generate(prompt=prompt, duration_seconds=duration_seconds)
    await log_usage(feature="video", provider=result.provider, model="text-to-video", tokens_used=0)
    return {"job_id": result.job_id, "status": result.status, "provider": result.provider, "video_url": result.video_url}
