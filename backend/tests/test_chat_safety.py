from unittest.mock import patch

from rest_framework import status
from rest_framework.test import APITestCase

from apps.ai_usage.models import AIUsageLog
from apps.conversations.models import ChatThread
from apps.users.models import User


class ChatSafetyTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(
            email="chat-safety@example.com", password="supersecret1", name="Chat Safety"
        )
        self.client.force_authenticate(self.user)
        self.thread = ChatThread.objects.create(user=self.user, title="Safety test")

    @patch("apps.conversations.views.append_assistant_reply")
    def test_same_request_id_deducts_once(self, mock_reply):
        mock_reply.return_value = self.thread.messages.create(role="assistant", content="hello")
        path = f"/api/chats/{self.thread.id}/messages"

        first = self.client.post(path, {"content": "hello"}, format="json", HTTP_X_REQUEST_ID="same-request")
        second = self.client.post(path, {"content": "hello"}, format="json", HTTP_X_REQUEST_ID="same-request")

        self.assertEqual(first.status_code, status.HTTP_201_CREATED)
        self.assertEqual(second.status_code, status.HTTP_201_CREATED)
        self.assertEqual(self.user.billing_transactions.filter(reference__startswith=f"chat:{self.thread.id}:").count(), 1)

    @patch("apps.conversations.services.httpx.post")
    def test_failed_ai_request_refunds_once_and_logs_failure(self, mock_post):
        mock_post.side_effect = OSError("provider unavailable")
        path = f"/api/chats/{self.thread.id}/messages"

        response = self.client.post(path, {"content": "hello"}, format="json", HTTP_X_REQUEST_ID="failed-request")

        self.assertEqual(response.status_code, status.HTTP_502_BAD_GATEWAY)
        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 200)
        self.assertEqual(self.user.billing_transactions.filter(transaction_type="refund").count(), 1)
        usage = AIUsageLog.objects.get(user=self.user, request_id="failed-request")
        self.assertEqual(usage.status, "failed")
        self.assertEqual(usage.provider, "unknown")

    @patch("apps.conversations.services.httpx.post")
    def test_success_logs_provider_model_and_credit_cost(self, mock_post):
        response = mock_post.return_value
        response.raise_for_status.return_value = None
        response.json.return_value = {
            "reply": "hello",
            "provider": "groq",
            "model": "openai/gpt-oss-20b",
            "tokens_used": 12,
        }
        path = f"/api/chats/{self.thread.id}/messages"

        result = self.client.post(path, {"content": "hello"}, format="json", HTTP_X_REQUEST_ID="success-request")

        self.assertEqual(result.status_code, status.HTTP_201_CREATED)
        usage = AIUsageLog.objects.get(user=self.user, request_id="success-request")
        self.assertEqual(usage.status, "succeeded")
        self.assertEqual(usage.provider, "groq")
        self.assertEqual(usage.model, "openai/gpt-oss-20b")
        self.assertEqual(usage.tokens_used, 12)
        self.assertEqual(usage.cost_credits, 10)

    @patch("apps.conversations.services.httpx.post")
    def test_chat_sends_bounded_structured_history(self, mock_post):
        response = mock_post.return_value
        response.raise_for_status.return_value = None
        response.json.return_value = {"reply": "rating", "provider": "groq", "model": "test"}
        self.thread.messages.create(role="user", content="Give me feedback on my resume.")
        self.thread.messages.create(role="assistant", content="Resume feedback.")
        path = f"/api/chats/{self.thread.id}/messages"

        result = self.client.post(path, {"content": "give me retting"}, format="json")

        self.assertEqual(result.status_code, status.HTTP_201_CREATED)
        payload = mock_post.call_args.kwargs["json"]
        self.assertEqual(payload["thread_id"], str(self.thread.id))
        self.assertEqual(
            payload["history"],
            [
                {"role": "user", "content": "Give me feedback on my resume."},
                {"role": "assistant", "content": "Resume feedback."},
            ],
        )

    @patch("apps.conversations.services.httpx.post")
    def test_chat_history_is_bounded_to_recent_thread_messages(self, mock_post):
        response = mock_post.return_value
        response.raise_for_status.return_value = None
        response.json.return_value = {"reply": "ok", "provider": "test", "model": "test"}
        for index in range(25):
            self.thread.messages.create(role="user", content=f"message-{index}")

        result = self.client.post(
            f"/api/chats/{self.thread.id}/messages",
            {"content": "follow up"},
            format="json",
        )

        self.assertEqual(result.status_code, status.HTTP_201_CREATED)
        history = mock_post.call_args.kwargs["json"]["history"]
        self.assertEqual(len(history), 20)
        self.assertEqual(history[0]["content"], "message-5")
        self.assertEqual(history[-1]["content"], "message-24")