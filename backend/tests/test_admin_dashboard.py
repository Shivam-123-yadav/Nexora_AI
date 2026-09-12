from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.audit.models import AuditLog
from apps.billing.models import BillingTransaction
from apps.ai_usage.models import AIUsageLog
from apps.credits.services import CreditService
from apps.users.models import User
from apps.notifications.models import Notification
from apps.support.models import SupportTicket
from apps.admin_dashboard.models import MaintenanceSetting


class AdminDashboardTests(APITestCase):
    def setUp(self):
        self.admin = User.objects.create_superuser(email="admin-dashboard@example.com", password="supersecret1", name="Admin")
        self.user = User.objects.create_user(email="normal-dashboard@example.com", password="supersecret1", name="Normal")
        self.admin_url = reverse("admin-overview")

    def test_superuser_can_access_overview(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get(self.admin_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["users"]["total"], 2)

    def test_overview_reports_consumed_credits_as_positive(self):
        BillingTransaction.objects.create(user=self.user, description="AI debit", credits=-25, transaction_type="debit")
        self.client.force_authenticate(self.admin)
        response = self.client.get(self.admin_url)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["credits"]["consumed"], 25)

    def test_normal_user_receives_forbidden(self):
        self.client.force_authenticate(self.user)
        response = self.client.get(self.admin_url)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_unauthenticated_user_receives_unauthorized(self):
        response = self.client.get(self.admin_url)
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    def test_users_are_paginated_and_real(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get(reverse("admin-users"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 2)
        self.assertEqual({row["email"] for row in response.data["results"]}, {self.admin.email, self.user.email})

    def test_credit_action_uses_credit_service_and_audit_log(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(
            reverse("admin-user-action", args=[self.user.id, "bonus"]),
            {"amount": 25},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 225)
        self.assertTrue(AuditLog.objects.filter(action="admin.user.bonus", user=self.admin, target_id=str(self.user.id)).exists())

    def test_superuser_target_cannot_be_modified(self):
        self.client.force_authenticate(self.admin)
        response = self.client.post(reverse("admin-user-action", args=[self.admin.id, "suspend"]), {}, format="json")
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_billing_and_usage_endpoints_do_not_expose_secrets(self):
        self.client.force_authenticate(self.admin)
        billing = self.client.get(reverse("admin-billing"))
        providers = self.client.get(reverse("admin-providers"))
        self.assertEqual(billing.status_code, status.HTTP_200_OK)
        self.assertEqual(providers.status_code, status.HTTP_200_OK)
        self.assertNotIn("RAZORPAY_KEY_SECRET", str(providers.data))
        self.assertNotIn("password", str(billing.data).lower())

    def test_admin_settings_are_protected_and_audited(self):
        self.client.force_authenticate(self.user)
        denied = self.client.get(reverse("admin-settings"))
        self.assertEqual(denied.status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(self.admin)
        response = self.client.patch(
            reverse("admin-settings"),
            {"plans": {"free": {"credit_allowance": 200}}},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(AuditLog.objects.filter(action="admin.settings.changed", user=self.admin).exists())

    def test_analytics_requires_superuser_and_uses_real_usage(self):
        AIUsageLog.objects.create(
            user=self.user,
            feature="chat",
            provider="test",
            model="test-model",
            cost_credits=12,
            status="succeeded",
        )
        endpoint = reverse("admin-analytics-overview")
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.get(endpoint).status_code, status.HTTP_403_FORBIDDEN)

        self.client.force_authenticate(self.admin)
        response = self.client.get(endpoint)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertGreaterEqual(response.data["ai"]["requests"], 1)
        self.assertGreaterEqual(response.data["ai"]["credits_consumed"], 12)

    def test_feature_analytics_returns_zero_for_unused_features(self):
        self.client.force_authenticate(self.admin)
        response = self.client.get(reverse("admin-analytics-features"))
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        features = {row["feature"]: row for row in response.data["features"]}
        self.assertEqual(features["video"]["requests"], 0)
        self.assertIsNone(features["video"]["success_rate"])

    def test_analytics_csv_is_admin_only_and_has_no_secrets(self):
        endpoint = reverse("admin-analytics-export")
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.get(endpoint).status_code, status.HTTP_403_FORBIDDEN)
        self.client.force_authenticate(self.admin)
        response = self.client.get(endpoint)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertNotIn("password", response.content.decode().lower())

    def test_notifications_are_user_isolated_and_readable(self):
        other = User.objects.create_user(email="other-dashboard@example.com", password="supersecret1", name="Other")
        Notification.objects.create(user=self.user, title="Mine", message="Private")
        Notification.objects.create(user=other, title="Other", message="Private")
        self.client.force_authenticate(self.user)
        response = self.client.get("/api/notifications")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        titles = {row["title"] for row in response.data["results"]}
        self.assertIn("Mine", titles)
        self.assertTrue(any(title.startswith("Welcome to Nexora AI") for title in titles))
        notification_id = next(row["id"] for row in response.data["results"] if row["title"] == "Mine")
        self.assertEqual(self.client.post(f"/api/notifications/{notification_id}/read").status_code, status.HTTP_200_OK)

    def test_support_tickets_are_user_isolated_and_admin_can_list(self):
        SupportTicket.objects.create(user=self.user, subject="Mine", description="Private")
        self.client.force_authenticate(self.admin)
        response = self.client.get("/api/admin/support")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.client.force_authenticate(self.user)
        own = self.client.get("/api/support/tickets")
        self.assertEqual(own.status_code, status.HTTP_200_OK)
        self.assertEqual(len(own.data["results"]), 1)

    def test_maintenance_blocks_users_but_not_admins(self):
        setting = MaintenanceSetting.current()
        setting.enabled = True
        setting.save(update_fields=["enabled", "updated_at"])
        self.client.force_authenticate(self.user)
        self.assertEqual(self.client.get("/api/notifications").status_code, status.HTTP_503_SERVICE_UNAVAILABLE)
        self.client.force_authenticate(self.admin)
        self.assertEqual(self.client.get(reverse("admin-overview")).status_code, status.HTTP_200_OK)
