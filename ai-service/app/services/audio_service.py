from app.core.config import get_settings
from app.providers.registry import get_audio_provider

from .usage_service import log_usage


async def synthesize_speech(text: str, voice: str = "default", provider: str | None = None) -> dict:
    settings = get_settings()
    provider_name = provider or settings.DEFAULT_AUDIO_PROVIDER
    result = await get_audio_provider(provider_name).text_to_speech(text, voice=voice)
    await log_usage(feature="audio", provider=result.provider, model="tts", tokens_used=0)
    return {"audio_url": result.audio_url, "provider": result.provider}


async def transcribe_audio(audio_url: str, provider: str | None = None) -> dict:
    settings = get_settings()
    provider_name = provider or settings.DEFAULT_AUDIO_PROVIDER
    result = await get_audio_provider(provider_name).transcribe(audio_url)
    await log_usage(feature="audio", provider=result.provider, model="stt", tokens_used=0)
    return {"text": result.text, "provider": result.provider}
