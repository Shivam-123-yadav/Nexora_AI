"""Generic entry point that runs the full orchestrator pipeline directly,
for callers that don't have a persisted chat thread (e.g. one-off tasks)."""
from fastapi import APIRouter, Depends
from pydantic import BaseModel

from app.api.dependencies import verify_internal_token
from app.orchestrator.orchestrator import run as run_orchestrator

router = APIRouter(prefix="/generate", tags=["generate"], dependencies=[Depends(verify_internal_token)])


class GenerateRequest(BaseModel):
    input: str
    session_id: str = "adhoc"


class GenerateResponse(BaseModel):
    reply: str
    task_type: str
    complexity: str
    agent_used: str | None = None


@router.post("", response_model=GenerateResponse)
async def generate(payload: GenerateRequest):
    result = await run_orchestrator(payload.session_id, payload.input)
    return GenerateResponse(
        reply=result["reply"],
        task_type=result["task_type"],
        complexity=result["complexity"],
        agent_used=result.get("agent_used"),
    )
