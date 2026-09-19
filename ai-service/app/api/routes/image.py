from fastapi import APIRouter, Depends

from app.api.dependencies import verify_internal_token
from app.core.exceptions import AIServiceError, ProviderNotConfiguredError, ProviderUnavailableError
from app.schemas.image import ImageGenerateRequest, ImageResponse
from app.services.image_service import generate_image

router = APIRouter(prefix="/image", tags=["image"], dependencies=[Depends(verify_internal_token)])


@router.post("/generate", response_model=ImageResponse)
async def generate(payload: ImageGenerateRequest):
    try:
        result = await generate_image(payload.prompt, provider=payload.provider, size=payload.size, n=payload.n)
        return ImageResponse(**result)
    except (ProviderNotConfiguredError, ProviderUnavailableError) as exc:
        raise AIServiceError(
            "Image provider is currently unavailable.",
            status_code=502,
            code="image_provider_unavailable",
        ) from exc
