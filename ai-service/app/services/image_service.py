from app.core.config import get_settings
from app.router.provider_router import route_image

from .usage_service import log_usage


async def generate_image(prompt: str, provider: str | None = None, size: str = "1024x1024", n: int = 1) -> dict:
    if not prompt or not prompt.strip():
        raise ValueError("Image prompt cannot be empty.")
    settings = get_settings()
    provider_name = provider or settings.DEFAULT_IMAGE_PROVIDER
    result = await route_image(prompt=prompt.strip(), preferred_provider=provider_name, size=size, n=n)
    model = result.raw.get("model") if isinstance(result.raw, dict) else None
    model = model or size
    await log_usage(feature="image", provider=result.provider, model=model, tokens_used=0)
    return {"urls": result.urls, "provider": result.provider, "model": model}
