from rest_framework import serializers

from .models import BillingTransaction, Plan


class PlanSerializer(serializers.ModelSerializer):
    price = serializers.CharField(source="price_display")
    creditAllowance = serializers.IntegerField(source="credit_allowance", read_only=True)

    class Meta:
        model = Plan
        fields = ["id", "name", "price", "cadence", "creditAllowance", "description", "features", "highlighted"]


class BalanceSerializer(serializers.Serializer):
    plan = serializers.CharField()
    credits = serializers.IntegerField()
    limit = serializers.IntegerField()
    credits_used = serializers.IntegerField()
    billing_cycle = serializers.CharField()
    period_started_at = serializers.DateTimeField()


class TransactionSerializer(serializers.ModelSerializer):
    date = serializers.DateTimeField(source="created_at", read_only=True)
    type = serializers.CharField(source="transaction_type", read_only=True)

    class Meta:
        model = BillingTransaction
        fields = [
            "id", "type", "description", "credits", "balance_before", "balance_after",
            "status", "provider", "reference", "date",
        ]
        read_only_fields = fields


class ChangePlanSerializer(serializers.Serializer):
    planId = serializers.CharField()

    def validate_planId(self, value):
        if not Plan.objects.filter(id=value).exists():
            raise serializers.ValidationError("Unknown plan.")
        return value
