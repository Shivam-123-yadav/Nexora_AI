from fastapi import Request
from fastapi.responses import JSONResponse


class AIServiceError(Exception):
    """Base class for all handled ai-service errors."""

    status_code = 400
    code = "ai_service_error"

    def __init__(self, message: str, status_code: int | None = None, code: str | None = None):
        self.message = message
        if status_code is not None:
            self.status_code = status_code
        if code is not None:
            self.code = code
        super().__init__(message)


class ProviderUnavailableError(AIServiceError):
    status_code = 502
    code = "provider_unavailable"


class ProviderNotConfiguredError(AIServiceError):
    status_code = 501
    code = "provider_not_configured"


class UnauthorizedError(AIServiceError):
    status_code = 401
    code = "unauthorized"


class ValidationFailedError(AIServiceError):
    status_code = 422
    code = "validation_failed"


async def ai_service_exception_handler(request: Request, exc: AIServiceError):
    return JSONResponse(
        status_code=exc.status_code,
        content={"error": {"code": exc.code, "message": exc.message}},
    )


async def unhandled_exception_handler(request: Request, exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"error": {"code": "internal_error", "message": "An unexpected error occurred."}},
    )
