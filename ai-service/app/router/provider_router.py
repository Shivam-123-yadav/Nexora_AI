"""
Resolves "give me a working LLM/image/audio/video provider" requests by
walking a fallback chain and skipping providers that are unhealthy or
raise ProviderNotConfiguredError / ProviderUnavailableError.
"""
import logging

import httpx

from app.core.exceptions import AIServiceError, ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.llm import LLMMessage, LLMResult
from app.providers.base.image import ImageResult
from app.providers.registry import get_audio_provider, get_image_provider, get_llm_provider, get_search_provider
from app.router import health
from app.router.fallback import chain_for

logger = logging.getLogger(__name__)


async def route_chat(messages: list[LLMMessage], preferred_provider: str | None, model: str | None) -> LLMResult:
    chain = [preferred_provider] if preferred_provider else []
    chain += [p for p in chain_for("llm") if p != preferred_provider]

    for provider_name in chain:
        if not health.is_healthy(provider_name):
            continue
        try:
            provider = get_llm_provider(provider_name)
            result = await provider.chat(messages, model=model or _default_model(provider_name))
            health.record_success(provider_name)
            return result
        except (ProviderNotConfiguredError, ProviderUnavailableError, httpx.HTTPError, TimeoutError, ConnectionError) as exc:
            logger.warning("LLM provider '%s' unavailable (%s)", provider_name, type(exc).__name__)
            health.record_failure(provider_name)
            continue

    raise AIServiceError(
        "No LLM provider is currently available.",
        status_code=503,
        code="no_provider_available",
    )


async def route_image(prompt: str, preferred_provider: str | None = None, size: str = "1024x1024", n: int = 1) -> ImageResult:
    chain = [preferred_provider] if preferred_provider else []
    chain += [p for p in chain_for("image") if p != preferred_provider]

    for provider_name in chain:
        if not health.is_healthy(provider_name):
            continue
        try:
            provider = get_image_provider(provider_name)
            result = await provider.generate(prompt=prompt, size=size, n=n)
            if not result.urls:
                raise ProviderUnavailableError(f"Image provider '{provider_name}' returned no image.")
            health.record_success(provider_name)
            return result
        except (ProviderNotConfiguredError, ProviderUnavailableError, httpx.HTTPError, TimeoutError, ConnectionError) as exc:
            logger.warning("Image provider '%s' unavailable (%s)", provider_name, type(exc).__name__)
            health.record_failure(provider_name)
            continue

    raise AIServiceError(
        "No image provider is currently available.",
        status_code=503,
        code="no_provider_available",
    )


async def route_search(query: str, preferred_provider: str | None, max_results: int = 5):
    chain = [preferred_provider] if preferred_provider else []
    chain += [p for p in chain_for("search") if p != preferred_provider]

    for provider_name in chain:
        try:
            provider = get_search_provider(provider_name)
            return await provider.search(query, max_results=max_results)
        except (ProviderNotConfiguredError, ProviderUnavailableError, httpx.HTTPError, TimeoutError, ConnectionError) as exc:
            logger.warning("Search provider '%s' unavailable (%s)", provider_name, type(exc).__name__)
            continue

    raise AIServiceError(
        "No search provider is currently available.",
        status_code=503,
        code="no_provider_available",
    )


async def route_speech(text: str, voice: str, preferred_provider: str | None):
    chain = [preferred_provider] if preferred_provider else []
    chain += [p for p in chain_for("audio") if p != preferred_provider]
    for provider_name in chain:
        if not health.is_healthy(provider_name):
            continue
        try:
            result = await get_audio_provider(provider_name).text_to_speech(text, voice=voice)
            if not result.audio_url:
                raise ProviderUnavailableError(f"Audio provider '{provider_name}' returned no speech.")
            health.record_success(provider_name)
            return result
        except (ProviderNotConfiguredError, ProviderUnavailableError, NotImplementedError, httpx.HTTPError, TimeoutError, ConnectionError) as exc:
            logger.warning("Audio TTS provider '%s' unavailable (%s)", provider_name, type(exc).__name__)
            health.record_failure(provider_name)
    raise AIServiceError("No audio speech provider is currently available.", status_code=503, code="no_provider_available")


async def route_transcription(audio_url: str, preferred_provider: str | None):
    chain = [preferred_provider] if preferred_provider else []
    chain += [p for p in chain_for("audio") if p != preferred_provider]
    for provider_name in chain:
        if not health.is_healthy(provider_name):
            continue
        try:
            result = await get_audio_provider(provider_name).transcribe(audio_url)
            if not result.text.strip():
                raise ProviderUnavailableError(f"Audio provider '{provider_name}' returned no transcript.")
            health.record_success(provider_name)
            return result
        except (ProviderNotConfiguredError, ProviderUnavailableError, NotImplementedError, httpx.HTTPError, TimeoutError, ConnectionError) as exc:
            logger.warning("Audio STT provider '%s' unavailable (%s)", provider_name, type(exc).__name__)
            health.record_failure(provider_name)
    raise AIServiceError("No audio transcription provider is currently available.", status_code=503, code="no_provider_available")


def _default_model(provider_name: str) -> str:
    return {
        "openai": "gpt-4o-mini",
        "anthropic": "claude-sonnet-5",
        "gemini": "gemini-2.0-flash",
        "xai": "grok-3",
        "mistral": "mistral-large-latest",
        "deepseek": "deepseek-chat",
        "qwen": "qwen-max",
        "cohere": "command-r-plus",
        "groq": "openai/gpt-oss-20b",
        "together": "meta-llama/Llama-3.3-70B-Instruct-Turbo",
        "fireworks": "accounts/fireworks/models/llama-v3p3-70b-instruct",
        "openrouter": "openai/gpt-4o-mini",
    }.get(provider_name, "gpt-4o-mini")
