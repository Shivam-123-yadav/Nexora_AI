from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.dependencies import verify_internal_token
from app.schemas.coding import CodeGenerateRequest, CodeResponse, CodeReviewRequest
from app.services.coding_service import generate_code, review_code
from app.tools.code_executor import CodeExecutionError, run_code

router = APIRouter(prefix="/coding", tags=["coding"], dependencies=[Depends(verify_internal_token)])


class CodeExecuteRequest(BaseModel):
    code: str
    language: str = "python"


class CodeExecuteResponse(BaseModel):
    output: str
    error: str | None = None


@router.post("/generate", response_model=CodeResponse)
async def generate(payload: CodeGenerateRequest):
    result = await generate_code(payload.instruction, language=payload.language, context_code=payload.context_code)
    return CodeResponse(**result)


@router.post("/review", response_model=CodeResponse)
async def review(payload: CodeReviewRequest):
    result = await review_code(payload.code, language=payload.language)
    return CodeResponse(**result)


@router.post("/execute", response_model=CodeExecuteResponse)
async def execute(payload: CodeExecuteRequest):
    """Execute code in the requested language and return the captured output."""
    if not payload.code.strip():
        return CodeExecuteResponse(output="", error="No code provided")

    try:
        output = await run_code(payload.code, payload.language)
        return CodeExecuteResponse(output=output, error=None)
    except CodeExecutionError as e:
        return CodeExecuteResponse(output="", error=str(e))
