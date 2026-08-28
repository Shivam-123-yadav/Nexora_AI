from rest_framework import serializers

from .models import BillingTransaction, Plan


class PlanSerializer(serializers.ModelSerializer):
    price = serializers.CharField(source="price_display")

    class Meta:
        model = Plan
        fields = ["id", "name", "price", "cadence", "description", "features", "highlighted"]


class BalanceSerializer(serializers.Serializer):
    credits = serializers.IntegerField()
    limit = serializers.IntegerField()


class TransactionSerializer(serializers.ModelSerializer):
    date = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = BillingTransaction
        fields = ["id", "description", "credits", "date"]
        read_only_fields = fields


class ChangePlanSerializer(serializers.Serializer):
    planId = serializers.CharField()

    def validate_planId(self, value):
        if not Plan.objects.filter(id=value).exists():
            raise serializers.ValidationError("Unknown plan.")
        return value
