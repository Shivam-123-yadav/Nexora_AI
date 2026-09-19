from unittest.mock import Mock, patch

from rest_framework import status
from rest_framework.test import APITestCase

from apps.agents.models import GeneratedImage
from apps.ai_usage.models import AIUsageLog
from apps.billing.models import BillingTransaction
from apps.users.models import User


class ImageGenerationTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="image@example.com", password="secret123", name="Image User")
        self.other = User.objects.create_user(email="other-image@example.com", password="secret123", name="Other")
        self.client.force_authenticate(self.user)
        self.path = "/api/images"

    @patch("apps.agents.views.httpx.post")
    def test_success_persists_image_and_usage(self, mock_post):
        response = mock_post.return_value
        response.raise_for_status.return_value = None
        response.json.return_value = {"urls": ["https://cdn.example/image.png"], "provider": "replicate", "model": "flux-schnell"}

        result = self.client.post(self.path, {"prompt": "A red kite over a lake"}, format="json", HTTP_X_REQUEST_ID="image-success")

        self.assertEqual(result.status_code, status.HTTP_201_CREATED)
        self.assertEqual(result.data["status"], "completed")
        self.assertEqual(result.data["provider"], "replicate")
        self.assertEqual(GeneratedImage.objects.filter(user=self.user).count(), 1)
        self.assertEqual(AIUsageLog.objects.get(request_id="image-success").status, "succeeded")
        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 150)

    @patch("apps.agents.views.httpx.post")
    def test_duplicate_request_returns_existing_image_without_second_charge(self, mock_post):
        response = mock_post.return_value
        response.raise_for_status.return_value = None
        response.json.return_value = {"urls": ["https://cdn.example/image.png"], "provider": "replicate", "model": "flux-schnell"}
        headers = {"HTTP_X_REQUEST_ID": "image-duplicate"}

        first = self.client.post(self.path, {"prompt": "A red kite"}, format="json", **headers)
        second = self.client.post(self.path, {"prompt": "A red kite"}, format="json", **headers)

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_post.call_count, 1)
        self.assertEqual(BillingTransaction.objects.filter(user=self.user, transaction_type="debit").count(), 1)

    @patch("apps.agents.views.httpx.post", side_effect=OSError("provider connection failed"))
    def test_provider_failure_marks_failed_and_refunds_once(self, _mock_post):
        result = self.client.post(self.path, {"prompt": "A failed image"}, format="json", HTTP_X_REQUEST_ID="image-failure")

        self.assertEqual(result.status_code, status.HTTP_502_BAD_GATEWAY)
        self.assertEqual(result.data["status"], "failed")
        self.assertNotIn("provider connection", result.data["error_message"])
        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 200)
        self.assertEqual(BillingTransaction.objects.filter(user=self.user, transaction_type="refund").count(), 1)
        self.assertEqual(AIUsageLog.objects.get(request_id="image-failure").status, "failed")

    def test_empty_prompt_and_unauthorized_request_are_rejected(self):
        self.assertEqual(self.client.post(self.path, {"prompt": "  "}, format="json").status_code, status.HTTP_400_BAD_REQUEST)
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(self.path).status_code, status.HTTP_401_UNAUTHORIZED)

    @patch("apps.agents.views.httpx.post")
    def test_history_is_isolated_by_user(self, mock_post):
        response = mock_post.return_value
        response.raise_for_status.return_value = None
        response.json.return_value = {"urls": ["https://cdn.example/private.png"], "provider": "replicate", "model": "flux-schnell"}
        self.client.post(self.path, {"prompt": "Private image"}, format="json", HTTP_X_REQUEST_ID="private-image")

        self.client.force_authenticate(self.other)
        result = self.client.get(self.path)

        self.assertEqual(result.status_code, status.HTTP_200_OK)
        self.assertEqual(result.data, [])