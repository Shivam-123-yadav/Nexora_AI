from unittest.mock import AsyncMock, patch

import pytest
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.core.exceptions import ProviderUnavailableError
from app.main import app
from app.providers.base.audio import SpeechResult, TranscriptionResult


client = TestClient(app)


def headers():
    return {"Authorization": f"Bearer {get_settings().INTERNAL_API_KEY}"}


@pytest.mark.parametrize("path,payload", [("/api/v1/audio/speech", {"text": ""}), ("/api/v1/audio/transcribe", {"audio_url": ""})])
def test_audio_rejects_empty_input(path, payload):
    response = client.post(path, json=payload, headers=headers())
    assert response.status_code == 422


def test_speech_returns_real_provider_result():
    result = SpeechResult(audio_url="data:audio/mpeg;base64,YQ==", provider="openai")
    with patch("app.router.provider_router.get_audio_provider", return_value=type("P", (), {"text_to_speech": AsyncMock(return_value=result)})()), patch(
        "app.router.provider_router.chain_for", return_value=["openai"]
    ):
        response = client.post("/api/v1/audio/speech", json={"text": "Hello"}, headers=headers())
    assert response.status_code == 200
    assert response.json()["provider"] == "openai"


def test_transcription_falls_back_after_provider_failure():
    first = AsyncMock(side_effect=ProviderUnavailableError("upstream quota"))
    second = AsyncMock(return_value=TranscriptionResult(text="hello world", provider="deepgram"))
    providers = [type("P", (), {"transcribe": first})(), type("P", (), {"transcribe": second})()]
    with patch("app.router.provider_router.get_audio_provider", side_effect=providers), patch(
        "app.router.provider_router.chain_for", return_value=["openai", "deepgram"]
    ), patch("app.router.provider_router.health.is_healthy", return_value=True):
        response = client.post("/api/v1/audio/transcribe", json={"audio_url": "http://localhost/audio.wav"}, headers=headers())
    assert response.status_code == 200
    assert response.json()["text"] == "hello world"


def test_audio_provider_failure_is_safe():
    with patch("app.router.provider_router.get_audio_provider", return_value=type("P", (), {"text_to_speech": AsyncMock(side_effect=ProviderUnavailableError("secret-key"))})()), patch(
        "app.router.provider_router.chain_for", return_value=["openai"]
    ), patch("app.router.provider_router.health.is_healthy", return_value=True):
        response = client.post("/api/v1/audio/speech", json={"text": "Hello"}, headers=headers())
    assert response.status_code == 503
    assert "secret-key" not in response.text
    assert "traceback" not in response.text.lower()