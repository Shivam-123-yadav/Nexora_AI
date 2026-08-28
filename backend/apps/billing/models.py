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

    class Meta:
        db_table = "billing_plans"

    def __str__(self):
        return self.name


class BillingTransaction(models.Model):
    """Matches frontend `Transaction` (services/billing.ts)."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="billing_transactions")
    description = models.CharField(max_length=255)
    credits = models.IntegerField(help_text="Negative = debit, positive = credit/top-up")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "billing_transactions"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} {self.credits:+d} ({self.description})"
