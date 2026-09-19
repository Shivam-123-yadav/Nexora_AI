from app.core.config import get_settings
from app.router.provider_router import route_speech, route_transcription

from .usage_service import log_usage


async def synthesize_speech(text: str, voice: str = "default", provider: str | None = None) -> dict:
    if not text or not text.strip():
        raise ValueError("Text is required for speech generation.")
    settings = get_settings()
    result = await route_speech(text.strip(), voice=voice, preferred_provider=provider or settings.DEFAULT_AUDIO_PROVIDER)
    await log_usage(feature="audio", provider=result.provider, model="tts", tokens_used=0)
    return {"audio_url": result.audio_url, "provider": result.provider}


async def transcribe_audio(audio_url: str, provider: str | None = None) -> dict:
    if not audio_url or not audio_url.strip():
        raise ValueError("Audio URL is required for transcription.")
    settings = get_settings()
    result = await route_transcription(audio_url.strip(), preferred_provider=provider or settings.DEFAULT_AUDIO_PROVIDER)
    await log_usage(feature="audio", provider=result.provider, model="stt", tokens_used=0)
    return {"text": result.text, "provider": result.provider}
