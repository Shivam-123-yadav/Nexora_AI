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
    credits = serializers.IntegerField(allow_null=True)
    limit = serializers.IntegerField(allow_null=True)
    credits_used = serializers.IntegerField(allow_null=True)
    billing_cycle = serializers.CharField()
    period_started_at = serializers.DateTimeField(allow_null=True)
    unlimited = serializers.BooleanField()
    billing_required = serializers.BooleanField()


class TransactionSerializer(serializers.ModelSerializer):
    date = serializers.DateTimeField(source="created_at", read_only=True)
    type = serializers.CharField(source="transaction_type", read_only=True)

    class Meta:
        model = BillingTransaction
        fields = [
            "id", "type", "description", "credits", "balance_before", "balance_after",
            "status", "provider", "reference", "plan", "amount_paise", "currency",
            "payment_id", "order_id", "date",
        ]
        read_only_fields = fields


class ChangePlanSerializer(serializers.Serializer):
    planId = serializers.CharField()

    def validate_planId(self, value):
        if not Plan.objects.filter(id=value).exists():
            raise serializers.ValidationError("Unknown plan.")
        return value


class CreateOrderSerializer(serializers.Serializer):
    plan_id = serializers.CharField()

    def validate_plan_id(self, value):
        plan = Plan.objects.filter(id=value).first()
        if plan is None:
            raise serializers.ValidationError("Invalid plan.", code="invalid_plan")
        if plan.id == "free":
            raise serializers.ValidationError("Free plan does not require payment.", code="invalid_plan")
        return value


class VerifyPaymentSerializer(serializers.Serializer):
    razorpay_order_id = serializers.CharField()
    razorpay_payment_id = serializers.CharField()
    razorpay_signature = serializers.CharField()
    plan_id = serializers.CharField()
