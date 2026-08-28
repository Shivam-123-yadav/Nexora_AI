from fastapi import APIRouter, Depends

from app.api.dependencies import verify_internal_token
from app.schemas.coding import CodeGenerateRequest, CodeResponse, CodeReviewRequest
from app.services.coding_service import generate_code, review_code

router = APIRouter(prefix="/coding", tags=["coding"], dependencies=[Depends(verify_internal_token)])


@router.post("/generate", response_model=CodeResponse)
async def generate(payload: CodeGenerateRequest):
    result = await generate_code(payload.instruction, language=payload.language, context_code=payload.context_code)
    return CodeResponse(**result)


@router.post("/review", response_model=CodeResponse)
async def review(payload: CodeReviewRequest):
    result = await review_code(payload.code, language=payload.language)
    return CodeResponse(**result)
