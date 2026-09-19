from unittest.mock import AsyncMock, patch

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.core.exceptions import ProviderUnavailableError
from app.main import app
from app.providers.base.image import ImageResult


client = TestClient(app)


def headers():
    return {"Authorization": f"Bearer {get_settings().INTERNAL_API_KEY}"}


def test_image_generation_returns_provider_and_model():
    result = ImageResult(urls=["https://cdn.example/image.png"], provider="replicate", raw={"model": "flux-schnell"})
    with patch("app.services.image_service.route_image", new=AsyncMock(return_value=result)):
        response = client.post("/api/v1/image/generate", json={"prompt": "A red kite"}, headers=headers())

    assert response.status_code == 200
    assert response.json() == {"urls": ["https://cdn.example/image.png"], "provider": "replicate", "model": "flux-schnell"}


def test_image_generation_hides_provider_failure_details():
    with patch("app.services.image_service.route_image", new=AsyncMock(side_effect=ProviderUnavailableError("secret-key-value"))):
        response = client.post("/api/v1/image/generate", json={"prompt": "A red kite"}, headers=headers())

    assert response.status_code == 502
    assert "secret-key-value" not in response.text
    assert "traceback" not in response.text.lower()