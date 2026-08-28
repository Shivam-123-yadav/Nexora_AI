from rest_framework import serializers

from .models import CreditLedger


class CreditLedgerSerializer(serializers.ModelSerializer):
    class Meta:
        model = CreditLedger
        fields = ["id", "amount", "reason", "balance_after", "created_at"]
        read_only_fields = fields
