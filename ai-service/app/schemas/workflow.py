from pydantic import BaseModel


class WorkflowStep(BaseModel):
    agent_id: str
    instruction: str


class WorkflowExecuteRequest(BaseModel):
    steps: list[WorkflowStep]


class WorkflowStepResult(BaseModel):
    agent_id: str
    output: str


class WorkflowExecuteResponse(BaseModel):
    steps: list[WorkflowStepResult]
