"""Shared FastAPI dependencies for the versioned API routes."""
from app.core.config import Settings, get_settings
from app.core.security import verify_internal_token

__all__ = ["get_settings", "verify_internal_token", "Settings"]
