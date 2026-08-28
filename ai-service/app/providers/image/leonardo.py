import asyncio

import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.image import BaseImageProvider, ImageResult

BASE_URL = "https://cloud.leonardo.ai/api/rest/v1"


class LeonardoProvider(BaseImageProvider):
    name = "leonardo"

    async def generate(self, prompt: str, size: str = "1024x1024", n: int = 1, **kwargs) -> ImageResult:
        settings = get_settings()
        if not settings.LEONARDO_API_KEY:
            raise ProviderNotConfiguredError("LEONARDO_API_KEY is not set.")

        width, height = (int(x) for x in size.lower().split("x"))
        headers = {"Authorization": f"Bearer {settings.LEONARDO_API_KEY}"}
        payload = {"prompt": prompt, "width": width, "height": height, "num_images": n}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(f"{BASE_URL}/generations", json=payload, headers=headers)
                resp.raise_for_status()
                generation_id = resp.json()["sdGenerationJob"]["generationId"]

                result = {}
                for _ in range(30):
                    await asyncio.sleep(2)
                    poll = await client.get(f"{BASE_URL}/generations/{generation_id}", headers=headers)
                    poll.raise_for_status()
                    result = poll.json()
                    if result.get("generations_by_pk", {}).get("status") == "COMPLETE":
                        break
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Leonardo request failed: {exc}") from exc

        images = result.get("generations_by_pk", {}).get("generated_images", [])
        urls = [img.get("url") for img in images]
        return ImageResult(urls=[u for u in urls if u], provider=self.name, raw=result)
