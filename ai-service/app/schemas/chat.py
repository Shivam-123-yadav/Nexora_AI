from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    thread_id: str
    message: str
    model: str | None = Field(default=None, description="Explicit model override, e.g. 'gpt-4o'")
    provider: str | None = Field(default=None, description="Explicit provider override, e.g. 'openai'")
    history: list[dict] = Field(default_factory=list, description="[{role, content}, ...] prior turns")
    project_instructions: str | None = Field(default=None, description="Instructions and context for the active project")


class ChatResponse(BaseModel):
    reply: str
    provider: str
    model: str
    tokens_used: int = 0
