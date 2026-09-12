from pydantic import BaseModel


class VideoGenerateRequest(BaseModel):
    prompt: str
    provider: str | None = None
    duration_seconds: int = 5
    ratio: str | None = None


class VideoResponse(BaseModel):
    job_id: str
    status: str
    provider: str
    video_url: str | None = None
