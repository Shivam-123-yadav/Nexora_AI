import uuid

from django.conf import settings
from django.db import models

from apps.billing.models import Plan

SUBSCRIPTION_STATUS_CHOICES = [
    ("trialing", "Trialing"),
    ("active", "Active"),
    ("past_due", "Past due"),
    ("canceled", "Canceled"),
]


class Subscription(models.Model):
    """Tracks the recurring billing state behind a user's current `Plan`."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="subscription")
    plan = models.ForeignKey(Plan, on_delete=models.PROTECT, related_name="subscriptions")
    status = models.CharField(max_length=20, choices=SUBSCRIPTION_STATUS_CHOICES, default="active")
    current_period_end = models.DateTimeField(null=True, blank=True)
    external_reference = models.CharField(max_length=255, blank=True, help_text="Stripe/Razorpay subscription id")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "subscriptions"

    def __str__(self):
        return f"{self.user} -> {self.plan_id} ({self.status})"
