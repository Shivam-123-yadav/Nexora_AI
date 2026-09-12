from unittest.mock import patch

from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from apps.agents.models import Agent
from apps.billing.models import BillingTransaction, PaymentOrder
from apps.billing.services import change_plan
from apps.credits.models import CreditLedger
from apps.credits.services import CreditService
from apps.users.models import User
from common.exceptions import GenerationFailedError, InsufficientCreditsError


class CreditServiceTests(APITestCase):
    def setUp(self):
        self.user = User.objects.create_user(email="credits@example.com", password="supersecret1", name="Credits")
        self.client.force_authenticate(self.user)

    def test_new_user_gets_free_plan_and_credits_once(self):
        self.assertEqual(self.user.plan, "free")
        self.assertEqual(self.user.credits, 200)
        self.assertTrue(self.user.free_plan_claimed)

        CreditService.get_balance(self.user)
        self.assertEqual(BillingTransaction.objects.filter(user=self.user).count(), 0)

    def test_free_plan_cannot_be_claimed_repeatedly(self):
        CreditService.deduct_credits(self.user, 10, "Chat generation", reference="free:spent")

        change_plan(self.user, "free")

        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 190)
        self.assertEqual(BillingTransaction.objects.filter(user=self.user, transaction_type="subscription").count(), 0)

    def test_deduction_creates_transaction_and_internal_ledger(self):
        transaction_record = CreditService.deduct_credits(
            self.user, 10, "Chat generation", reference="chat:test-1"
        )

        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 190)
        self.assertEqual(transaction_record.transaction_type, "debit")
        self.assertEqual(transaction_record.balance_before, 200)
        self.assertEqual(transaction_record.balance_after, 190)
        self.assertEqual(CreditLedger.objects.filter(user=self.user, amount=-10).count(), 1)

    def test_insufficient_credits_is_rejected(self):
        self.user.credits = 5
        self.user.save(update_fields=["credits"])

        with self.assertRaises(InsufficientCreditsError):
            CreditService.deduct_credits(self.user, 10, "Chat generation", reference="chat:too-large")

        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 5)
        self.assertFalse(BillingTransaction.objects.filter(user=self.user).exists())

    def test_failed_generation_refunds_reserved_credits(self):
        self.assertTrue(Agent.objects.filter(id="creative").exists())

        with patch("apps.agents.views.run_agent", side_effect=GenerationFailedError()):
            response = self.client.post(
                "/api/agents/creative/run",
                {"input": "make an image"},
                format="json",
                HTTP_X_REQUEST_ID="failed-generation-1",
            )

        self.assertEqual(response.status_code, status.HTTP_502_BAD_GATEWAY)
        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 200)
        self.assertEqual(BillingTransaction.objects.filter(user=self.user).count(), 2)
        self.assertEqual(BillingTransaction.objects.filter(user=self.user, transaction_type="refund").count(), 1)

    def test_same_generation_reference_does_not_double_deduct(self):
        CreditService.deduct_credits(self.user, 10, "Chat generation", reference="chat:once")
        CreditService.deduct_credits(self.user, 10, "Chat generation", reference="chat:once")

        self.user.refresh_from_db()
        self.assertEqual(self.user.credits, 190)
        self.assertEqual(BillingTransaction.objects.filter(user=self.user, transaction_type="debit").count(), 1)

    def test_balance_api_reports_backend_usage(self):
        CreditService.deduct_credits(self.user, 10, "Chat generation", reference="chat:balance")

        response = self.client.get(reverse("billing-balance"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["credits"], 190)
        self.assertEqual(response.data["limit"], 200)
        self.assertEqual(response.data["credits_used"], 10)
        self.assertEqual(response.data["billing_cycle"], "monthly")

    def test_user_cannot_access_another_users_transactions(self):
        other = User.objects.create_user(email="other@example.com", password="supersecret1", name="Other")
        CreditService.deduct_credits(other, 10, "Other chat", reference="other:chat")

        response = self.client.get(reverse("billing-transactions"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)

    def test_legacy_plan_switch_rows_are_not_shown_as_credit_activity(self):
        BillingTransaction.objects.create(
            user=self.user,
            description="Switched to Free plan",
            credits=-4800,
        )

        response = self.client.get(reverse("billing-transactions"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.data["count"], 0)

    def test_paid_plan_creates_pending_order_without_activation(self):
        response = self.client.post(reverse("billing-checkout"), {"planId": "pro"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_402_PAYMENT_REQUIRED)
        self.user.refresh_from_db()
        self.assertEqual(self.user.plan, "free")
        self.assertEqual(PaymentOrder.objects.filter(user=self.user, plan_id="pro", status="pending").count(), 1)

    def test_superuser_has_unlimited_balance_and_no_credit_transactions(self):
        admin = User.objects.create_superuser(
            email="admin@example.com",
            password="supersecret1",
            name="Admin",
        )
        admin.credits = 0
        admin.credit_limit = 0
        admin.save(update_fields=["credits", "credit_limit"])

        balance = CreditService.get_balance(admin)
        CreditService.deduct_credits(admin, 100000, "Admin AI operation", reference="admin:test")
        CreditService.add_credits(admin, 100, "Admin credit", reference="admin:add")
        CreditService.refund_credits(admin, 100, "Admin refund", reference="admin:refund")

        admin.refresh_from_db()
        self.assertTrue(balance["unlimited"])
        self.assertFalse(balance["billing_required"])
        self.assertIsNone(balance["credits"])
        self.assertIsNone(balance["limit"])
        self.assertEqual(admin.credits, 0)
        self.assertFalse(BillingTransaction.objects.filter(user=admin).exists())

    def test_superuser_bypasses_create_order(self):
        admin = User.objects.create_superuser(
            email="admin-order@example.com",
            password="supersecret1",
            name="Admin Order",
        )
        self.client.force_authenticate(admin)

        response = self.client.post(reverse("billing-create-order"), {"plan_id": "pro"}, format="json")

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(response.data["unlimited"])
        self.assertEqual(PaymentOrder.objects.filter(user=admin).count(), 0)

        balance = self.client.get(reverse("billing-balance"))
        self.assertEqual(balance.status_code, status.HTTP_200_OK)
        self.assertEqual(balance.data["plan"], "Admin")
        self.assertTrue(balance.data["unlimited"])
        self.assertIsNone(balance.data["credits"])

    def test_superuser_bypasses_checkout_and_verify_payment(self):
        admin = User.objects.create_superuser(
            email="admin-payment@example.com",
            password="supersecret1",
            name="Admin Payment",
        )
        self.client.force_authenticate(admin)

        checkout = self.client.post(reverse("billing-checkout"), {"planId": "power"}, format="json")
        verify = self.client.post(reverse("billing-verify-payment"), {}, format="json")

        self.assertEqual(checkout.status_code, status.HTTP_200_OK)
        self.assertEqual(verify.status_code, status.HTTP_200_OK)
        self.assertEqual(PaymentOrder.objects.filter(user=admin).count(), 0)

    def test_normal_user_with_zero_credits_is_still_restricted(self):
        self.user.credits = 0
        self.user.save(update_fields=["credits"])

        self.assertFalse(CreditService.has_enough_credits(self.user, 1))
        with self.assertRaises(InsufficientCreditsError):
            CreditService.deduct_credits(self.user, 1, "Normal AI operation", reference="normal:blocked")

    def test_staff_without_superuser_status_is_not_unlimited(self):
        staff = User.objects.create_user(email="staff@example.com", password="supersecret1", name="Staff")
        staff.is_staff = True
        staff.credits = 0
        staff.save(update_fields=["is_staff", "credits"])

        self.assertFalse(CreditService.has_enough_credits(staff, 1))
