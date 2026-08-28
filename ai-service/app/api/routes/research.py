from fastapi import APIRouter, Depends

from app.api.dependencies import verify_internal_token
from app.schemas.research import ResearchRequest, ResearchResponse
from app.services.research_service import run_research

router = APIRouter(prefix="/research", tags=["research"], dependencies=[Depends(verify_internal_token)])


@router.post("", response_model=ResearchResponse)
async def research(payload: ResearchRequest):
    result = await run_research(payload.query, depth=payload.depth)
    return ResearchResponse(**result)
