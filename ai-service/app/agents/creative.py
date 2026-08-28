from app.core.config import get_settings
from app.providers.registry import get_image_provider

from .base import Agent


class CreativeAgent(Agent):
    """Generates images. Falls back to describing a prompt-engineered concept
    in text if no image provider is configured, so `run()` never hard-fails."""

    agent_id = "creative"
    tools = []
    system_prompt = (
        "You are the Creative Agent for Nexora AI. Turn the user's idea into a vivid, "
        "detailed image-generation prompt, then request the image."
    )

    async def run(self, input_text: str, context: dict | None = None) -> str:
        settings = get_settings()
        try:
            provider = get_image_provider(settings.DEFAULT_IMAGE_PROVIDER)
            result = await provider.generate(prompt=input_text)
            if result.urls:
                return result.urls[0]
        except Exception:  # noqa: BLE001
            pass
        return await super().run(input_text, context)
