import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.image import BaseImageProvider, ImageResult


class GoogleImageProvider(BaseImageProvider):
    """Google Gemini native image generation."""

    name = "google"

    async def generate(self, prompt: str, size: str = "1024x1024", n: int = 1, **kwargs) -> ImageResult:
        settings = get_settings()
        if not settings.GEMINI_API_KEY:
            raise ProviderNotConfiguredError("GEMINI_API_KEY is not set.")

        model = kwargs.get("model", "gemini-2.5-flash-image")
        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        payload = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {"responseModalities": ["IMAGE"]},
        }
        params = {"key": settings.GEMINI_API_KEY}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(url, json=payload, params=params)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Google Imagen request failed: {exc}") from exc

        data = resp.json()
        urls = [
            f"data:{part['inlineData'].get('mimeType', 'image/png')};base64,{part['inlineData']['data']}"
            for candidate in data.get("candidates", [])
            for part in candidate.get("content", {}).get("parts", [])
            if part.get("inlineData", {}).get("data")
        ]
        return ImageResult(urls=urls, provider=self.name, raw=data)
