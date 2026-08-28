"""
Write-only helper for recording audit events. Never raises: audit logging
must never break the calling request.
"""
import logging

logger = logging.getLogger(__name__)


def _client_ip(request):
    if not request:
        return None
    forwarded = request.META.get("HTTP_X_FORWARDED_FOR")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


def log_action(user=None, action: str = "", organization=None, target=None, metadata=None, request=None):
    from .models import AuditLog

    try:
        AuditLog.objects.create(
            user=user,
            organization=organization,
            action=action,
            target_type=type(target).__name__ if target is not None else "",
            target_id=str(getattr(target, "pk", "")) if target is not None else "",
            metadata=metadata or {},
            ip_address=_client_ip(request),
        )
    except Exception:  # noqa: BLE001
        logger.exception("Failed to write audit log for action=%s", action)
