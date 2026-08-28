"""Verifies the shared-secret Bearer token sent by the Django backend."""
from fastapi import Depends, Header

from .config import Settings, get_settings
from .exceptions import UnauthorizedError


async def verify_internal_token(
    authorization: str = Header(default=""),
    settings: Settings = Depends(get_settings),
) -> None:
    if not authorization.startswith("Bearer "):
        raise UnauthorizedError("Missing or malformed Authorization header.")

    token = authorization.removeprefix("Bearer ").strip()
    if not settings.INTERNAL_API_KEY or token != settings.INTERNAL_API_KEY:
        raise UnauthorizedError("Invalid internal API key.")
