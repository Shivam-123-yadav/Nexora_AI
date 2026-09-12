from .models import SecurityEvent
import logging


logger = logging.getLogger(__name__)


def record_event(event, status="info", user=None, request=None, metadata=None):
    """Write a redacted security event without breaking the request path."""
    try:
        metadata = metadata or {}
        blocked_keys = {"password", "token", "access_token", "refresh", "api_key", "secret"}
        safe_metadata = {key: value for key, value in metadata.items() if key.lower() not in blocked_keys}
        return SecurityEvent.objects.create(
            user=user,
            event=event,
            status=status,
            metadata=safe_metadata,
            ip_address=request.META.get("REMOTE_ADDR") if request else None,
            user_agent=(request.META.get("HTTP_USER_AGENT", "")[:500] if request else ""),
        )
    except Exception:  # noqa: BLE001
        logger.exception("Security event recording failed for event=%s", event)
        return None