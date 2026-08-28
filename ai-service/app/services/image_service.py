from app.core.config import get_settings
from app.providers.registry import get_image_provider

from .usage_service import log_usage


async def generate_image(prompt: str, provider: str | None = None, size: str = "1024x1024", n: int = 1) -> dict:
    settings = get_settings()
    provider_name = provider or settings.DEFAULT_IMAGE_PROVIDER
    result = await get_image_provider(provider_name).generate(prompt=prompt, size=size, n=n)
    await log_usage(feature="image", provider=result.provider, model=size, tokens_used=0)
    return {"urls": result.urls, "provider": result.provider}
