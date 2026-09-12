import logging

import httpx
from django.conf import settings
from common.exceptions import GenerationFailedError

from .models import Agent

logger = logging.getLogger(__name__)


def run_agent(agent: Agent, input_text: str) -> str:
    """Delegates execution to the FastAPI ai-service's agents/manager.py."""
    try:
        response = httpx.post(
            f"{settings.AI_SERVICE_BASE_URL}/api/v1/agents/{agent.id}/run",
            json={"input": input_text},
            headers={"Authorization": f"Bearer {settings.AI_SERVICE_API_KEY}"},
            timeout=60.0,
        )
        response.raise_for_status()
        return response.json().get("result", "")
    except (httpx.HTTPError, ValueError) as exc:
        logger.warning("ai-service unreachable for agent run: %s", exc)
        raise GenerationFailedError() from exc
