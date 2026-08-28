"""
Redis-backed key/value store for conversation memory. Falls back to an
in-process dict when Redis isn't reachable, so local dev works without it.
"""
import json
import logging

import redis.asyncio as redis

from app.core.config import get_settings

logger = logging.getLogger(__name__)

_fallback_store: dict[str, str] = {}
_client: redis.Redis | None = None


def _get_client() -> redis.Redis:
    global _client
    if _client is None:
        settings = get_settings()
        _client = redis.from_url(settings.REDIS_URL, decode_responses=True)
    return _client


async def close_client() -> None:
    global _client
    if _client is not None:
        await _client.aclose()
        _client = None


async def set_value(key: str, value: dict, ttl_seconds: int = 60 * 60 * 24 * 7) -> None:
    payload = json.dumps(value)
    try:
        client = _get_client()
        await client.set(key, payload, ex=ttl_seconds)
    except Exception:  # noqa: BLE001
        logger.warning("Redis unavailable, using in-memory memory store fallback.")
        _fallback_store[key] = payload


async def get_value(key: str) -> dict | None:
    try:
        client = _get_client()
        raw = await client.get(key)
    except Exception:  # noqa: BLE001
        raw = _fallback_store.get(key)

    return json.loads(raw) if raw else None


async def delete_value(key: str) -> None:
    try:
        client = _get_client()
        await client.delete(key)
    except Exception:  # noqa: BLE001
        _fallback_store.pop(key, None)
