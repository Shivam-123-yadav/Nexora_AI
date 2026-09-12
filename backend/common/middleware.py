import threading
import uuid
import logging

from django.http import JsonResponse
from django.db.utils import OperationalError, ProgrammingError

_thread_locals = threading.local()
logger = logging.getLogger(__name__)


def get_current_user():
    """Retrieve the current request's user from anywhere (e.g. model signals)."""
    return getattr(_thread_locals, "user", None)


class CurrentUserMiddleware:
    """Stashes request.user in thread-local storage for use in signals/services."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        _thread_locals.user = getattr(request, "user", None)
        response = self.get_response(request)
        _thread_locals.user = None
        return response


class RequestIDMiddleware:
    """Attaches a unique X-Request-ID header to every response for tracing
    across Django -> FastAPI ai-service calls."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        request.request_id = request.headers.get("X-Request-ID", str(uuid.uuid4()))
        response = self.get_response(request)
        response["X-Request-ID"] = request.request_id
        return response


class MaintenanceModeMiddleware:
    """Keep ordinary product traffic available only when maintenance is off."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        if request.path.startswith("/api/") and not request.path.startswith(("/api/auth/", "/api/admin/")):
            from apps.admin_dashboard.models import MaintenanceSetting
            try:
                setting = MaintenanceSetting.current()
                if setting.enabled and not getattr(request.user, "is_superuser", False):
                    return JsonResponse({"code": "MAINTENANCE", "detail": setting.message}, status=503)
            except (OperationalError, ProgrammingError):
                # A missing maintenance table must not take down normal APIs.
                logger.warning("Maintenance setting unavailable; allowing request to continue.")
        return self.get_response(request)
