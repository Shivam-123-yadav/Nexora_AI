from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.registry import get_video_provider

from .usage_service import log_usage


async def generate_video(prompt: str, provider: str | None = None, duration_seconds: int = 5, ratio: str | None = None) -> dict:
    settings = get_settings()
    primary_provider = provider or settings.DEFAULT_VIDEO_PROVIDER
    providers = [primary_provider]

    if primary_provider != "runway":
        providers.append("runway")

    last_error: Exception | None = None

    for provider_name in providers:
        try:
            result = await get_video_provider(provider_name).generate(
                prompt=prompt,
                duration_seconds=duration_seconds,
                ratio=ratio,
            )
            await log_usage(feature="video", provider=result.provider, model="text-to-video", tokens_used=0)
            return {"job_id": result.job_id, "status": result.status, "provider": result.provider, "video_url": result.video_url}
        except (ProviderNotConfiguredError, ProviderUnavailableError) as exc:
            last_error = exc
            continue

    if last_error is not None:
        raise ProviderUnavailableError(
            f"Video generation failed on all configured providers ({', '.join(providers)}). Final error: {last_error}"
        ) from last_error

    raise ProviderUnavailableError("Video generation failed on all configured providers.")
