from pydantic import BaseModel


class AgentRunRequest(BaseModel):
    input: str
    context: dict = {}


class AgentRunResponse(BaseModel):
    agent_id: str
    result: str
