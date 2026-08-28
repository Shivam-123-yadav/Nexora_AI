from fastapi import APIRouter, Depends

from app.agents.manager import AGENT_REGISTRY, agent_manager
from app.api.dependencies import verify_internal_token
from app.schemas.agent import AgentRunRequest, AgentRunResponse

router = APIRouter(prefix="/agents", tags=["agents"], dependencies=[Depends(verify_internal_token)])


@router.get("")
async def list_agents():
    return {"agents": list(AGENT_REGISTRY.keys())}


@router.post("/{agent_id}/run", response_model=AgentRunResponse)
async def run_agent(agent_id: str, payload: AgentRunRequest):
    result = await agent_manager.run(agent_id, payload.input, payload.context)
    return AgentRunResponse(agent_id=agent_id, result=result)
