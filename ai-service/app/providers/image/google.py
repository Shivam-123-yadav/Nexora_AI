import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.image import BaseImageProvider, ImageResult


class GoogleImageProvider(BaseImageProvider):
    """Google Imagen via the Gemini API."""

    name = "google"

    async def generate(self, prompt: str, size: str = "1024x1024", n: int = 1, **kwargs) -> ImageResult:
        settings = get_settings()
        if not settings.GEMINI_API_KEY:
            raise ProviderNotConfiguredError("GEMINI_API_KEY is not set.")

        model = kwargs.get("model", "imagen-3.0-generate-002")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:predict"
        payload = {"instances": [{"prompt": prompt}], "parameters": {"sampleCount": n}}
        params = {"key": settings.GEMINI_API_KEY}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(url, json=payload, params=params)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Google Imagen request failed: {exc}") from exc

        data = resp.json()
        urls = [f"data:image/png;base64,{p['bytesBase64Encoded']}" for p in data.get("predictions", [])]
        return ImageResult(urls=urls, provider=self.name, raw=data)
