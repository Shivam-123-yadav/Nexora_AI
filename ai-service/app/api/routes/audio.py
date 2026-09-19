from fastapi import APIRouter, Depends

from app.api.dependencies import verify_internal_token
from app.core.exceptions import AIServiceError, ProviderNotConfiguredError, ProviderUnavailableError
from app.schemas.audio import SpeechRequest, SpeechResponse, TranscriptionRequest, TranscriptionResponse
from app.services.audio_service import synthesize_speech, transcribe_audio

router = APIRouter(prefix="/audio", tags=["audio"], dependencies=[Depends(verify_internal_token)])


@router.post("/speech", response_model=SpeechResponse)
async def speech(payload: SpeechRequest):
    try:
        result = await synthesize_speech(payload.text, voice=payload.voice, provider=payload.provider)
        return SpeechResponse(**result)
    except ValueError as exc:
        raise AIServiceError(str(exc), status_code=422, code="invalid_audio_request") from exc
    except (ProviderNotConfiguredError, ProviderUnavailableError) as exc:
        raise AIServiceError("Audio speech provider is currently unavailable.", status_code=503, code="audio_provider_unavailable") from exc


@router.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe(payload: TranscriptionRequest):
    try:
        result = await transcribe_audio(payload.audio_url, provider=payload.provider)
        return TranscriptionResponse(**result)
    except ValueError as exc:
        raise AIServiceError(str(exc), status_code=422, code="invalid_audio_request") from exc
    except (ProviderNotConfiguredError, ProviderUnavailableError) as exc:
        raise AIServiceError("Audio transcription provider is currently unavailable.", status_code=503, code="audio_provider_unavailable") from exc
