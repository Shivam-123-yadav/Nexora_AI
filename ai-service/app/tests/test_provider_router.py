from unittest.mock import AsyncMock, patch

import httpx
import pytest

from app.core.exceptions import AIServiceError, ProviderUnavailableError
from app.providers.base.llm import LLMMessage, LLMResult
from app.router.provider_router import route_chat


@pytest.mark.asyncio
async def test_route_chat_falls_back_after_provider_failure():
    first = AsyncMock(side_effect=ProviderUnavailableError("rate limited"))
    second = AsyncMock(
        return_value=LLMResult(text="provider two", model="model-2", provider="provider-2")
    )

    with patch("app.router.provider_router.chain_for", return_value=["provider-1", "provider-2"]), patch(
        "app.router.provider_router.get_llm_provider", side_effect=[type("P", (), {"chat": first})(), type("P", (), {"chat": second})()]
    ), patch("app.router.provider_router.health.is_healthy", return_value=True):
        result = await route_chat([LLMMessage(role="user", content="hello")], "provider-1", None)

    assert result.text == "provider two"
    assert result.provider == "provider-2"
    first.assert_awaited_once()
    second.assert_awaited_once()


@pytest.mark.asyncio
async def test_route_chat_returns_safe_error_when_all_providers_fail():
    failure = AsyncMock(side_effect=TimeoutError("secret-api-key-value"))

    with patch("app.router.provider_router.chain_for", return_value=["provider-1", "provider-2"]), patch(
        "app.router.provider_router.get_llm_provider", return_value=type("P", (), {"chat": failure})()
    ):
        with pytest.raises(AIServiceError) as raised:
            await route_chat([LLMMessage(role="user", content="hello")], "provider-1", None)

    assert raised.value.status_code == 503
    assert raised.value.code == "no_provider_available"
    assert "secret-api-key-value" not in raised.value.message
    assert failure.await_count == 2


@pytest.mark.asyncio
@pytest.mark.parametrize(
    "failure",
    [
        httpx.ReadTimeout("provider timeout"),
        httpx.HTTPStatusError("429", request=httpx.Request("POST", "https://provider.test"), response=httpx.Response(429)),
        ConnectionError("connection refused"),
    ],
)
async def test_route_chat_treats_transport_and_rate_limit_errors_as_fallbacks(failure):
    first = AsyncMock(side_effect=failure)
    second = AsyncMock(return_value=LLMResult(text="recovered", model="model-2", provider="provider-2"))

    with patch("app.router.provider_router.chain_for", return_value=["provider-1", "provider-2"]), patch(
        "app.router.provider_router.get_llm_provider", side_effect=[type("P", (), {"chat": first})(), type("P", (), {"chat": second})()]
    ), patch("app.router.provider_router.health.is_healthy", return_value=True):
        result = await route_chat([LLMMessage(role="user", content="hello")], "provider-1", None)

    assert result.text == "recovered"