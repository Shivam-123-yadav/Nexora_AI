import uuid

from django.conf import settings
from django.db import models


class CreditLedger(models.Model):
    """
    Internal, append-only ledger of every credit movement (distinct from
    apps.billing.BillingTransaction, which is the user-facing statement).
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="credit_ledger_entries")
    amount = models.IntegerField(help_text="Positive = credit added, negative = credit spent")
    reason = models.CharField(max_length=255)
    balance_after = models.IntegerField()
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "credit_ledger"
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.user} {self.amount:+d} ({self.reason})"
