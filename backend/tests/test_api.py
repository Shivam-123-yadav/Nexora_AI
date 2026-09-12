from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.users.models import User


class ApiSmokeTests(APITestCase):
    """High-level checks that each app's router is wired up under /api/."""

    def setUp(self):
        self.user = User.objects.create_user(email="smoke@example.com", password="supersecret1", name="Smoke")
        self.client.force_authenticate(self.user)

    def test_agents_endpoint_is_public_and_seeded(self):
        resp = self.client.get(reverse("agent-list"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_billing_balance_endpoint(self):
        resp = self.client.get(reverse("billing-balance"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["credits"], 200)

    def test_billing_plans_are_ordered_free_pro_power(self):
        resp = self.client.get(reverse("billing-plans"))

        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual([plan["id"] for plan in resp.data["results"]], ["free", "pro", "power"])

    def test_billing_checkout_requires_payment_for_paid_plan(self):
        resp = self.client.post(reverse("billing-checkout"), {"planId": "pro"}, format="json")
        self.assertEqual(resp.status_code, status.HTTP_402_PAYMENT_REQUIRED)
        self.assertEqual(resp.data["error"]["code"], "payment_required")

    def test_notifications_endpoint(self):
        resp = self.client.get(reverse("notification-list"))
        self.assertEqual(resp.status_code, status.HTTP_200_OK)

    def test_me_endpoint_patch_updates_name_and_avatar_color(self):
        resp = self.client.patch(
            reverse("auth-me"),
            {"name": "Updated Name", "avatar_color": "azure"},
            format="json",
        )

        self.assertEqual(resp.status_code, status.HTTP_200_OK)
        self.assertEqual(resp.data["name"], "Updated Name")
        self.assertEqual(resp.data["avatarColor"], "azure")

        self.user.refresh_from_db()
        self.assertEqual(self.user.name, "Updated Name")
        self.assertEqual(self.user.avatar_color, "azure")
