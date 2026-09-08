import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.image import BaseImageProvider, ImageResult

DEFAULT_ENDPOINT = "https://fal.run/fal-ai/flux/schnell"


class FalProvider(BaseImageProvider):
    name = "fal"

    async def generate(self, prompt: str, size: str = "1024x1024", n: int = 1, **kwargs) -> ImageResult:
        settings = get_settings()
        if not settings.FAL_API_KEY:
            raise ProviderNotConfiguredError("FAL_API_KEY is not set.")

        endpoint = kwargs.get("endpoint", DEFAULT_ENDPOINT)
        headers = {"Authorization": f"Key {settings.FAL_API_KEY}"}
        payload = {"prompt": prompt, "num_images": n}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(endpoint, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                detail = resp.text[:300] if "resp" in locals() else "no response"
                raise ProviderUnavailableError(f"fal.ai request failed: {exc}; provider says: {detail}") from exc

        data = resp.json()
        urls = [img.get("url") for img in data.get("images", [])]
        return ImageResult(urls=[u for u in urls if u], provider=self.name, raw=data)
