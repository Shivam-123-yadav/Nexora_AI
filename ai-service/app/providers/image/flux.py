import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.image import BaseImageProvider, ImageResult

# Black Forest Labs' FLUX models, official API.
API_URL = "https://api.bfl.ml/v1/flux-pro-1.1"


class FluxProvider(BaseImageProvider):
    name = "flux"

    async def generate(self, prompt: str, size: str = "1024x1024", n: int = 1, **kwargs) -> ImageResult:
        settings = get_settings()
        if not settings.BFL_API_KEY:
            raise ProviderNotConfiguredError("BFL_API_KEY is not set.")

        width, height = (int(x) for x in size.lower().split("x"))
        payload = {"prompt": prompt, "width": width, "height": height}
        headers = {"X-Key": settings.BFL_API_KEY}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"FLUX request failed: {exc}") from exc

        data = resp.json()
        # FLUX returns a polling URL; caller (image_service) is expected to poll it.
        urls = [data.get("result", {}).get("sample")] if data.get("result") else []
        return ImageResult(urls=[u for u in urls if u], provider=self.name, raw=data)
