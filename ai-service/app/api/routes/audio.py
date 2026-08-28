from fastapi import APIRouter, Depends

from app.api.dependencies import verify_internal_token
from app.schemas.audio import SpeechRequest, SpeechResponse, TranscriptionRequest, TranscriptionResponse
from app.services.audio_service import synthesize_speech, transcribe_audio

router = APIRouter(prefix="/audio", tags=["audio"], dependencies=[Depends(verify_internal_token)])


@router.post("/speech", response_model=SpeechResponse)
async def speech(payload: SpeechRequest):
    result = await synthesize_speech(payload.text, voice=payload.voice, provider=payload.provider)
    return SpeechResponse(**result)


@router.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe(payload: TranscriptionRequest):
    result = await transcribe_audio(payload.audio_url, provider=payload.provider)
    return TranscriptionResponse(**result)
