from unittest.mock import Mock, patch

from django.core.files.uploadedfile import SimpleUploadedFile
from rest_framework import status
from rest_framework.test import APITestCase

from apps.agents.models import AudioRecord
from apps.billing.models import BillingTransaction
from apps.users.models import User


class AudioGenerationTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="audio@example.com", password="secret123", name="Audio User")
        self.other = User.objects.create_user(email="other-audio@example.com", password="secret123", name="Other")
        self.client.force_authenticate(self.user)
        self.path = "/api/audio"

    @patch("apps.agents.views.httpx.post")
    def test_transcription_persists_and_history_is_isolated(self, mock_post):
        response = mock_post.return_value
        response.raise_for_status.return_value = None
        response.json.return_value = {"text": "hello from audio", "provider": "deepgram", "model": "nova-2"}
        audio = SimpleUploadedFile("meeting.wav", b"RIFF" + b"0" * 20, content_type="audio/wav")

        result = self.client.post(self.path, {"kind": "stt", "file": audio}, format="multipart", HTTP_X_REQUEST_ID="stt-one")

        self.assertEqual(result.status_code, status.HTTP_201_CREATED)
        self.assertEqual(result.data["transcript"], "hello from audio")
        self.assertEqual(AudioRecord.objects.get(request_id="stt-one").provider, "deepgram")
        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 190)
        self.client.force_authenticate(self.other)
        self.assertEqual(self.client.get(self.path).data, [])

    @patch("apps.agents.views.httpx.post")
    def test_tts_duplicate_request_does_not_charge_twice(self, mock_post):
        response = mock_post.return_value
        response.raise_for_status.return_value = None
        response.json.return_value = {"audio_url": "data:audio/mpeg;base64,YQ==", "provider": "openai", "model": "tts-1"}
        headers = {"HTTP_X_REQUEST_ID": "tts-one"}

        first = self.client.post(self.path, {"kind": "tts", "text": "Hello"}, format="json", **headers)
        second = self.client.post(self.path, {"kind": "tts", "text": "Hello"}, format="json", **headers)

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.assertEqual(mock_post.call_count, 1)
        self.assertEqual(BillingTransaction.objects.filter(user=self.user, transaction_type="debit").count(), 1)

    @patch("apps.agents.views.httpx.post", side_effect=OSError("provider unavailable"))
    def test_audio_failure_refunds_once_and_rejects_invalid_files(self, _mock_post):
        invalid = SimpleUploadedFile("notes.txt", b"not audio", content_type="text/plain")
        invalid_response = self.client.post(self.path, {"kind": "stt", "file": invalid}, format="multipart")
        self.assertEqual(invalid_response.status_code, status.HTTP_400_BAD_REQUEST)

        audio = SimpleUploadedFile("meeting.mp3", b"audio", content_type="audio/mpeg")
        result = self.client.post(self.path, {"kind": "stt", "file": audio}, format="multipart", HTTP_X_REQUEST_ID="stt-fail")
        self.assertEqual(result.status_code, status.HTTP_502_BAD_GATEWAY)
        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 200)
        self.assertEqual(BillingTransaction.objects.filter(user=self.user, transaction_type="refund").count(), 1)