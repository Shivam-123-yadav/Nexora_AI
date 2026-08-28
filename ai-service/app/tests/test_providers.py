import pytest

from app.core.exceptions import ProviderNotConfiguredError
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
