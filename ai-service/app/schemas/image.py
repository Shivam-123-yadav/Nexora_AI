from pydantic import BaseModel


class ImageGenerateRequest(BaseModel):
    prompt: str
    provider: str | None = None
    size: str = "1024x1024"
    n: int = 1


class ImageEditRequest(BaseModel):
    prompt: str
    image_url: str
    provider: str | None = None


class ImageResponse(BaseModel):
    urls: list[str]
    provider: str
    model: str
