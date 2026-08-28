"""Executes a Workflow's ordered agent steps (mirrors Django's apps.workflows.tasks)."""
from fastapi import APIRouter, Depends

from app.agents.manager import agent_manager
from app.api.dependencies import verify_internal_token
from app.schemas.workflow import WorkflowExecuteRequest, WorkflowExecuteResponse, WorkflowStepResult

router = APIRouter(prefix="/workflows", tags=["workflows"], dependencies=[Depends(verify_internal_token)])


@router.post("/execute", response_model=WorkflowExecuteResponse)
async def execute(payload: WorkflowExecuteRequest):
    results = []
    for step in payload.steps:
        output = await agent_manager.run(step.agent_id, step.instruction)
        results.append(WorkflowStepResult(agent_id=step.agent_id, output=output))
    return WorkflowExecuteResponse(steps=results)
