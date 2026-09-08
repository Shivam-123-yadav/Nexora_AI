import base64

import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.image import BaseImageProvider, ImageResult

API_URL = "https://api.stability.ai/v2beta/stable-image/generate/core"


class StabilityProvider(BaseImageProvider):
    name = "stability"

    async def generate(self, prompt: str, size: str = "1024x1024", n: int = 1, **kwargs) -> ImageResult:
        settings = get_settings()
        if not settings.STABILITY_API_KEY:
            raise ProviderNotConfiguredError("STABILITY_API_KEY is not set.")

        headers = {"Authorization": f"Bearer {settings.STABILITY_API_KEY}", "Accept": "application/json"}
        data = {"prompt": prompt, "output_format": "png"}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(API_URL, headers=headers, files={"none": ""}, data=data)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                detail = resp.text[:300] if "resp" in locals() else "no response"
                raise ProviderUnavailableError(f"Stability request failed: {exc}; provider says: {detail}") from exc

        payload = resp.json()
        image_b64 = payload.get("image")
        urls = [f"data:image/png;base64,{image_b64}"] if image_b64 else []
        return ImageResult(urls=urls, provider=self.name, raw=payload)
