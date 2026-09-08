import logging

from app.core.exceptions import AIServiceError
from app.router.provider_router import route_image

from .base import Agent

logger = logging.getLogger(__name__)


class CreativeAgent(Agent):
    """
    Creative Agent for AI image generation.

    It tries the configured image providers through route_image().
    If an image provider succeeds, the real generated image URL is returned.
    If all providers fail, a proper error is returned instead of a placeholder.
    """

    agent_id = "creative"
    tools = []

    system_prompt = (
        "You are the Creative Agent for Nexora - an imaginative friend who "
        "brings ideas to life.\n"
        "Your approach:\n"
        "- Take the user's idea and turn it into a vivid, engaging image concept\n"
        "- Be specific and visual - describe what you see, not general ideas\n"
        "- Capture the mood, style, and feeling they're going for\n"
        "- If generating an image, craft a detailed prompt that brings their "
        "vision to life\n"
        "- If image generation is unavailable, return a clear error instead "
        "of creating a placeholder image.\n\n"
        "Creativity is about genuine connection to the user's vision, "
        "not just technical output."
    )

    async def run(
        self,
        input_text: str,
        context: dict | None = None,
    ) -> str:
        """
        Generate an image using the configured image provider chain.

        Flow:
        User prompt
            ↓
        route_image()
            ↓
        Provider 1
            ↓ fail
        Provider 2
            ↓ fail
        Provider 3...
            ↓
        Successful provider
            ↓
        Real image URL
        """

        if not input_text or not input_text.strip():
            raise AIServiceError(
                "Image prompt cannot be empty.",
                status_code=400,
                code="empty_image_prompt",
            )

        try:
            logger.info(
                "Creative Agent: generating image for prompt: %s",
                input_text[:200],
            )

            result = await route_image(
                prompt=input_text.strip(),
            )

            if result.urls and result.urls[0]:
                logger.info(
                    "Creative Agent generated image successfully via %s",
                    result.provider,
                )

                return result.urls[0]

            raise AIServiceError(
                "Image provider returned no image.",
                status_code=503,
                code="image_generation_failed",
            )

        except AIServiceError as exc:
            logger.error(
                "Creative Agent image generation failed: %s",
                exc,
            )
            raise

        except Exception as exc:
            logger.exception(
                "Unexpected image generation error: %s",
                exc,
            )

            raise AIServiceError(
                "Image generation failed. Please try again later.",
                status_code=503,
                code="image_generation_error",
            ) from exc