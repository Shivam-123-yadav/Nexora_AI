from fastapi import APIRouter, Depends

from app.api.dependencies import verify_internal_token
from app.schemas.video import VideoGenerateRequest, VideoResponse
from app.services.video_service import generate_video

router = APIRouter(prefix="/video", tags=["video"], dependencies=[Depends(verify_internal_token)])


@router.post("/generate", response_model=VideoResponse)
async def generate(payload: VideoGenerateRequest):
    result = await generate_video(
        payload.prompt,
        provider=payload.provider,
        duration_seconds=payload.duration_seconds,
        ratio=payload.ratio,
    )
    return VideoResponse(**result)
