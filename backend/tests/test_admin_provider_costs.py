from decimal import Decimal

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.ai_usage.models import AIUsageLog, ProviderPricing
from apps.ai_usage.services import record_usage
from apps.users.models import User


class AdminProviderCostTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(email="provider-admin@example.com", password="supersecret1", name="Admin")
        self.user = User.objects.create_user(email="provider-user@example.com", password="supersecret1", name="User")
        self.client.force_authenticate(self.admin)

    def test_provider_status_hides_secrets_and_exposes_real_usage(self):
        AIUsageLog.objects.create(user=self.user, feature="chat", provider="openai", model="gpt-test", status="succeeded", cost_credits=10, estimated_provider_cost=Decimal("0.12"))
        response = self.client.get(reverse("admin-providers"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("routing", response.data)
        self.assertNotIn("API_KEY", str(response.data))
        openai = next(row for row in response.data["results"] if row["provider"] == "openai")
        self.assertEqual(openai["request_count"], 1)

    def test_cost_aggregation_keeps_missing_pricing_as_null(self):
        AIUsageLog.objects.create(user=self.user, feature="image", provider="replicate", model="img-test", status="succeeded", cost_credits=50)
        AIUsageLog.objects.create(user=self.user, feature="chat", provider="openai", model="gpt-test", status="succeeded", cost_credits=10, estimated_provider_cost=Decimal("0.12"))
        response = self.client.get(reverse("admin-ai-costs"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["total_cost"], "0.120000")

    def test_credit_economics_uses_backend_configured_costs(self):
        response = self.client.get(reverse("admin-credit-economics"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        costs = {row["feature"]: row for row in response.data["features"]}
        self.assertEqual(costs["chat"]["credits"], 10)
        self.assertTrue(costs["video"]["configured"])

    def test_pricing_negative_values_are_rejected(self):
        response = self.client.patch(reverse("admin-settings"), {"plans": {"pro": {"amount_paise": -1}}}, format="json")
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

    def test_usage_record_calculates_configured_token_cost(self):
        ProviderPricing.objects.create(provider="openai", model="gpt-test", unit="1k_tokens", rate=Decimal("0.50"))
        row = record_usage(user=self.user, feature="chat", provider="openai", model="gpt-test", tokens_used=2000)
        self.assertEqual(row.estimated_provider_cost, Decimal("1.000000"))

    def test_usage_record_returns_no_cost_without_pricing(self):
        row = record_usage(user=self.user, feature="image", provider="unpriced", model="img", tokens_used=100)
        self.assertIsNone(row.estimated_provider_cost)

    def test_normal_user_cannot_read_cost_modules(self):
        self.client.force_authenticate(self.user)
        for name in ("admin-providers", "admin-ai-costs", "admin-credit-economics", "admin-ai-requests", "admin-provider-errors"):
            self.assertEqual(self.client.get(reverse(name)).status_code, status.HTTP_403_FORBIDDEN)

    def test_ai_requests_are_paginated(self):
        for index in range(3):
            AIUsageLog.objects.create(user=self.user, feature="chat", provider="openai", model=f"model-{index}", status="failed")
        response = self.client.get(reverse("admin-ai-requests"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 3)
