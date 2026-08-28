import threading
import uuid

_thread_locals = threading.local()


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
