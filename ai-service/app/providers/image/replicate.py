import asyncio

import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.image import BaseImageProvider, ImageResult

PREDICTIONS_URL = "https://api.replicate.com/v1/predictions"
DEFAULT_MODEL = "black-forest-labs/flux-schnell"


class ReplicateImageProvider(BaseImageProvider):
    """Generic Replicate runner — works with any model version string."""

    name = "replicate"

    async def generate(self, prompt: str, size: str = "1024x1024", n: int = 1, **kwargs) -> ImageResult:
        settings = get_settings()
        if not settings.REPLICATE_API_KEY:
            raise ProviderNotConfiguredError("REPLICATE_API_KEY is not set.")

        model = kwargs.get("model", DEFAULT_MODEL)
        headers = {"Authorization": f"Bearer {settings.REPLICATE_API_KEY}", "Content-Type": "application/json"}
        payload = {"input": {"prompt": prompt, "num_outputs": n}}

        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                if "/" in model and len(model.split("/")) == 2:
                    owner, model_name = model.split("/", 1)
                    endpoint = f"https://api.replicate.com/v1/models/{owner}/{model_name}/predictions"
                    resp = await client.post(endpoint, json=payload, headers=headers)
                else:
                    resp = await client.post(f"{PREDICTIONS_URL}", json={**payload, "version": model}, headers=headers)
                resp.raise_for_status()
                prediction = resp.json()

                # Poll until the prediction finishes (Replicate is async by design).
                for _ in range(30):
                    if prediction["status"] in ("succeeded", "failed", "canceled"):
                        break
                    await asyncio.sleep(2)
                    poll = await client.get(prediction["urls"]["get"], headers=headers)
                    poll.raise_for_status()
                    prediction = poll.json()
            except httpx.HTTPError as exc:
                detail = resp.text[:300] if "resp" in locals() else "no response"
                raise ProviderUnavailableError(f"Replicate request failed: {exc}; provider says: {detail}") from exc

        output = prediction.get("output") or []
        urls = output if isinstance(output, list) else [output]
        if not urls:
            raise ProviderUnavailableError("Replicate returned no generated image.")
        return ImageResult(urls=urls, provider=self.name, raw=prediction)
