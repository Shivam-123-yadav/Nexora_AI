import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.image import BaseImageProvider, ImageResult

API_URL = "https://api.openai.com/v1/images/generations"


class OpenAIImageProvider(BaseImageProvider):
    name = "openai"

    async def generate(self, prompt: str, size: str = "1024x1024", n: int = 1, **kwargs) -> ImageResult:
        settings = get_settings()
        if not settings.OPENAI_API_KEY:
            raise ProviderNotConfiguredError("OPENAI_API_KEY is not set.")

        payload = {"model": kwargs.get("model", "gpt-image-1"), "prompt": prompt, "size": size, "n": n}
        headers = {"Authorization": f"Bearer {settings.OPENAI_API_KEY}"}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"OpenAI image request failed: {exc}") from exc

        data = resp.json()
        urls = [item.get("url") or f"data:image/png;base64,{item.get('b64_json')}" for item in data.get("data", [])]
        return ImageResult(urls=urls, provider=self.name, raw=data)
