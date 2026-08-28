"""
Fire-and-forget usage logging back to the Django backend's apps.ai_usage,
so credit accounting and analytics stay centralized in one database.
Never raises: a logging failure must not break the user-facing request.
"""
import logging

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)


async def log_usage(feature: str, provider: str, model: str, tokens_used: int = 0, cost_credits: int = 0) -> None:
    settings = get_settings()
    # NOTE: In production this would carry the end user's id/token so Django
    # can attribute the usage row; wire that through from the calling route
    # once auth context is threaded from the backend request.
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            await client.post(
                "http://localhost:8000/api/ai-usage/internal/",
                json={"feature": feature, "provider": provider, "model": model,
                      "tokens_used": tokens_used, "cost_credits": cost_credits},
                headers={"Authorization": f"Bearer {settings.INTERNAL_API_KEY}"},
            )
    except Exception:  # noqa: BLE001
        logger.debug("Usage logging to Django backend skipped/unreachable (feature=%s)", feature)
