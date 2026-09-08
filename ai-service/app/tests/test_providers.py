import pytest

from app.core.exceptions import ProviderNotConfiguredError
from app.providers.base.llm import LLMMessage
from app.providers.llm.openai import OpenAIProvider


@pytest.mark.asyncio
async def test_openai_provider_raises_when_unconfigured(monkeypatch):
    from app.core import config

    config.get_settings.cache_clear()
    monkeypatch.setenv("OPENAI_API_KEY", "")

    provider = OpenAIProvider()
    with pytest.raises(ProviderNotConfiguredError):
        await provider.chat(messages=[], model="gpt-4o-mini")

    config.get_settings.cache_clear()


@pytest.mark.asyncio
async def test_openai_provider_uses_large_default_token_budget(monkeypatch):
    from app.core import config

    config.get_settings.cache_clear()
    monkeypatch.setenv("OPENAI_API_KEY", "real-key")
    captured = {}

    class FakeResponse:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "choices": [{"message": {"content": "full answer"}}],
                "usage": {"total_tokens": 42},
            }

    class FakeAsyncClient:
        def __init__(self, *args, **kwargs):
            pass

        async def __aenter__(self):
            return self

        async def __aexit__(self, exc_type, exc, tb):
            return False

        async def post(self, url, json, headers):
            captured["url"] = url
            captured["payload"] = json
            captured["headers"] = headers
            return FakeResponse()

    monkeypatch.setattr("app.providers.llm.openai.httpx.AsyncClient", FakeAsyncClient)

    result = await OpenAIProvider().chat([LLMMessage(role="user", content="long question")], model="gpt-4o-mini")

    assert result.text == "full answer"
    assert captured["payload"]["max_tokens"] >= 4096
    config.get_settings.cache_clear()
