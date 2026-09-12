import uuid

from django.conf import settings
from django.db import models

from common.constants import PLAN_CHOICES


class Plan(models.Model):
    """Matches frontend `PlanDef` (constants/agents.ts `plans`)."""

    id = models.CharField(primary_key=True, max_length=20, choices=PLAN_CHOICES)
    name = models.CharField(max_length=50)
    price_display = models.CharField(max_length=30, help_text="e.g. '₹1,499'")
    cadence = models.CharField(max_length=30, default="/ month")
    description = models.TextField(blank=True)
    features = models.JSONField(default=list)
    credit_allowance = models.PositiveIntegerField()
    highlighted = models.BooleanField(default=False)
    amount_paise = models.PositiveIntegerField(default=0)

    class Meta:
        db_table = "billing_plans"

    def __str__(self):
        return self.name


class BillingTransaction(models.Model):
    """User-facing, append-only record of every credit movement."""

    TYPE_CHOICES = [
        ("credit", "Credit"),
        ("debit", "Debit"),
        ("refund", "Refund"),
        ("bonus", "Bonus"),
        ("subscription", "Subscription"),
    ]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("completed", "Completed"),
        ("failed", "Failed"),
        ("refunded", "Refunded"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="billing_transactions")
    description = models.CharField(max_length=255)
    credits = models.IntegerField(help_text="Negative = debit, positive = credit/top-up")
    transaction_type = models.CharField(max_length=20, choices=TYPE_CHOICES, default="credit")
    balance_before = models.PositiveIntegerField(default=0)
    balance_after = models.PositiveIntegerField(default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="completed")
    provider = models.CharField(max_length=50, blank=True, default="")
    reference = models.CharField(max_length=255, blank=True, null=True, unique=True)
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, null=True, blank=True, related_name="transactions")
    amount_paise = models.PositiveIntegerField(default=0)
    currency = models.CharField(max_length=3, default="INR")
    payment_id = models.CharField(max_length=255, blank=True, default="")
    order_id = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "billing_transactions"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} {self.credits:+d} ({self.description})"


class PaymentOrder(models.Model):
    """Provider-neutral pending order for a future payment integration."""

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("paid", "Paid"),
        ("failed", "Failed"),
        ("cancelled", "Cancelled"),
    ]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="payment_orders")
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name="payment_orders")
    provider = models.CharField(max_length=50, default="razorpay")
    amount_display = models.CharField(max_length=30)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="pending")
    provider_order_id = models.CharField(max_length=255, blank=True, default="")
    amount_paise = models.PositiveIntegerField(default=0)
    currency = models.CharField(max_length=3, default="INR")
    razorpay_payment_id = models.CharField(max_length=255, blank=True, default="")
    razorpay_signature = models.CharField(max_length=255, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "billing_payment_orders"
        ordering = ["-created_at"]
