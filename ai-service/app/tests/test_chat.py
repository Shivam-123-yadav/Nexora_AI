import pytest
from fastapi.testclient import TestClient
from unittest.mock import AsyncMock, patch

from app.core.config import get_settings
from app.main import app

client = TestClient(app)


def _auth_headers():
    settings = get_settings()
    return {"Authorization": f"Bearer {settings.INTERNAL_API_KEY}"}


def test_chat_requires_internal_auth():
    resp = client.post("/api/v1/chat", json={"thread_id": "t1", "message": "hi"})
    assert resp.status_code == 401


def test_health_check_is_public():
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_javascript_execution_is_supported():
    resp = client.post(
        "/api/v1/coding/execute",
        json={"code": "console.log('hello from js')", "language": "javascript"},
        headers=_auth_headers(),
    )
    assert resp.status_code == 200, resp.text
    assert resp.json()["output"].strip() == "hello from js"
    assert resp.json()["error"] is None


def test_chat_forwards_structured_history_to_orchestrator():
    history = [{"role": "user", "content": "Give me feedback on my resume."}]
    with patch(
        "app.api.routes.chat.handle_chat",
        new=AsyncMock(return_value={"reply": "rating", "provider": "test", "model": "test"}),
    ) as handle_chat:
        resp = client.post(
            "/api/v1/chat",
            json={"thread_id": "thread-1", "message": "rate it", "history": history},
            headers=_auth_headers(),
        )

    assert resp.status_code == 200
    handle_chat.assert_awaited_once_with("thread-1", "rate it", None, history=history)
