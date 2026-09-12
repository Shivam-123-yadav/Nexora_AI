import json
from unittest.mock import Mock, patch

from django.test import override_settings
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.billing.models import BillingTransaction, PaymentOrder, Plan
from apps.users.models import User


class RazorpayBillingTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="razorpay@example.com", password="supersecret1", name="Razorpay User")
        self.client.force_authenticate(self.user)
        self.plan = Plan.objects.get(id="pro")

    def provider_mock(self, *, signature_ok=True, payment_status="captured", amount=29900):
        provider = Mock()
        if signature_ok:
            provider.verify_payment_signature.return_value = None
        else:
            provider.verify_payment_signature.side_effect = ValueError("invalid signature")
        provider.create_order.return_value = {"id": "order_test_1", "amount": amount, "currency": "INR"}
        provider.fetch_order.return_value = {"id": "order_test_1", "amount": amount, "currency": "INR", "status": "paid"}
        provider.fetch_payment.return_value = {
            "id": "pay_test_1",
            "order_id": "order_test_1",
            "amount": amount,
            "status": payment_status,
        }
        provider.verify_webhook_signature.return_value = None
        provider.fetch_order_payments.return_value = {"items": [{"id": "pay_test_1", "status": payment_status}]}
        return provider

    @override_settings(RAZORPAY_KEY_ID="rzp_test_key", RAZORPAY_KEY_SECRET="test_secret")
    @patch("apps.billing.services.RazorpayService")
    def test_create_order_uses_database_amount_and_returns_safe_data(self, service_class):
        provider = self.provider_mock()
        service_class.return_value = provider

        response = self.client.post(
            reverse("billing-create-order"),
            {"plan_id": "pro", "amount": 1, "credits": 1},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["amount"], 29900)
        self.assertEqual(response.data["plan_id"], "pro")
        self.assertEqual(response.data["razorpay_key_id"], "rzp_test_key")
        self.assertNotIn("RAZORPAY_KEY_SECRET", response.data)
        local_order = PaymentOrder.objects.get(user=self.user)
        self.assertEqual(local_order.amount_paise, 29900)
        self.assertEqual(local_order.status, "pending")

    def test_free_plan_cannot_create_paid_order(self):
        response = self.client.post(reverse("billing-create-order"), {"plan_id": "free"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(PaymentOrder.objects.filter(user=self.user).count(), 0)

    def test_unauthenticated_user_cannot_create_order(self):
        self.client.force_authenticate(None)

        response = self.client.post(reverse("billing-create-order"), {"plan_id": "pro"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)

    @override_settings(RAZORPAY_KEY_ID="rzp_test_key", RAZORPAY_KEY_SECRET="test_secret")
    @patch("apps.billing.services.RazorpayService")
    def test_valid_payment_activates_plan_and_grants_credits_once(self, service_class):
        provider = self.provider_mock()
        service_class.return_value = provider
        payment_order = PaymentOrder.objects.create(
            user=self.user,
            plan=self.plan,
            provider_order_id="order_test_1",
            amount_display=self.plan.price_display,
            amount_paise=29900,
        )

        payload = {
            "razorpay_order_id": "order_test_1",
            "razorpay_payment_id": "pay_test_1",
            "razorpay_signature": "valid",
            "plan_id": "pro",
        }
        first = self.client.post(reverse("billing-verify-payment"), payload, format="json")
        second = self.client.post(reverse("billing-verify-payment"), payload, format="json")

        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        payment_order.refresh_from_db()
        self.assertEqual(self.user.plan, "pro")
        self.assertEqual(self.user.credits, 1000)
        self.assertEqual(payment_order.status, "paid")
        self.assertEqual(BillingTransaction.objects.filter(payment_id="pay_test_1").count(), 1)

    @override_settings(RAZORPAY_KEY_ID="rzp_test_key", RAZORPAY_KEY_SECRET="test_secret")
    @patch("apps.billing.services.RazorpayService")
    def test_invalid_signature_does_not_activate_plan(self, service_class):
        provider = self.provider_mock(signature_ok=False)
        service_class.return_value = provider
        PaymentOrder.objects.create(
            user=self.user,
            plan=self.plan,
            provider_order_id="order_test_1",
            amount_display=self.plan.price_display,
            amount_paise=29900,
        )

        response = self.client.post(
            reverse("billing-verify-payment"),
            {
                "razorpay_order_id": "order_test_1",
                "razorpay_payment_id": "pay_test_1",
                "razorpay_signature": "invalid",
                "plan_id": "pro",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.user.refresh_from_db()
        self.assertEqual(self.user.plan, "free")
        self.assertEqual(self.user.credits, 200)

    @override_settings(RAZORPAY_KEY_ID="rzp_test_key", RAZORPAY_KEY_SECRET="test_secret")
    @patch("apps.billing.services.RazorpayService")
    def test_wrong_provider_amount_does_not_activate_plan(self, service_class):
        provider = self.provider_mock(amount=30000)
        service_class.return_value = provider
        PaymentOrder.objects.create(
            user=self.user,
            plan=self.plan,
            provider_order_id="order_test_1",
            amount_display=self.plan.price_display,
            amount_paise=29900,
        )

        response = self.client.post(
            reverse("billing-verify-payment"),
            {
                "razorpay_order_id": "order_test_1",
                "razorpay_payment_id": "pay_test_1",
                "razorpay_signature": "valid",
                "plan_id": "pro",
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.user.refresh_from_db()
        self.assertEqual(self.user.plan, "free")

    @override_settings(RAZORPAY_KEY_ID="rzp_test_key", RAZORPAY_KEY_SECRET="test_secret", RAZORPAY_WEBHOOK_SECRET="webhook_secret")
    @patch("apps.billing.webhooks.RazorpayService")
    def test_webhook_is_verified_and_idempotent(self, service_class):
        provider = self.provider_mock()
        service_class.return_value = provider
        PaymentOrder.objects.create(
            user=self.user,
            plan=self.plan,
            provider_order_id="order_test_1",
            amount_display=self.plan.price_display,
            amount_paise=29900,
        )
        body = json.dumps({
            "event": "payment.captured",
            "payload": {
                "payment": {"entity": {"id": "pay_test_1", "order_id": "order_test_1"}},
            },
        })

        first = self.client.post(reverse("billing-razorpay-webhook"), body, content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE="valid")
        second = self.client.post(reverse("billing-razorpay-webhook"), body, content_type="application/json", HTTP_X_RAZORPAY_SIGNATURE="valid")

        self.assertEqual(first.status_code, status.HTTP_200_OK)
        self.assertEqual(second.status_code, status.HTTP_200_OK)
        self.user.refresh_from_db()
        self.assertEqual(self.user.plan, "pro")
        self.assertEqual(BillingTransaction.objects.filter(payment_id="pay_test_1").count(), 1)
