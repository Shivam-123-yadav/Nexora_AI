"""Tracks per-provider health so the router/fallback chain can skip a
provider that has been failing recently, instead of waiting for a timeout
on every single request."""
import time

_FAILURE_WINDOW_SECONDS = 60
_FAILURE_THRESHOLD = 3

_failures: dict[str, list[float]] = {}


def record_failure(provider: str) -> None:
    now = time.time()
    history = _failures.setdefault(provider, [])
    history.append(now)
    _failures[provider] = [t for t in history if now - t < _FAILURE_WINDOW_SECONDS]


def record_success(provider: str) -> None:
    _failures.pop(provider, None)


def is_healthy(provider: str) -> bool:
    history = _failures.get(provider, [])
    return len(history) < _FAILURE_THRESHOLD
