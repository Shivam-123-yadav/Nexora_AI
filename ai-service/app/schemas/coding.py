from pydantic import BaseModel


class CodeGenerateRequest(BaseModel):
    instruction: str
    language: str = "python"
    context_code: str | None = None


class CodeReviewRequest(BaseModel):
    code: str
    language: str = "python"


class CodeResponse(BaseModel):
    code: str
    explanation: str
    language: str
