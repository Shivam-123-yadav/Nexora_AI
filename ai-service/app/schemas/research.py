from pydantic import BaseModel


class ResearchRequest(BaseModel):
    query: str
    depth: str = "standard"  # "quick" | "standard" | "deep"


class SourceRef(BaseModel):
    name: str
    url: str


class ResearchResponse(BaseModel):
    summary: str
    sources: list[SourceRef]
    recommendation: str
