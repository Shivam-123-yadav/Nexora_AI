from rest_framework import serializers

from apps.audit.models import AuditLog
from apps.billing.models import BillingTransaction
from apps.credits.models import CreditLedger
from apps.ai_usage.models import AIUsageLog
from apps.users.models import User


class AdminUserSerializer(serializers.ModelSerializer):
    plan = serializers.CharField(source="get_plan_display")
    ai_usage = serializers.IntegerField(read_only=True)

    class Meta:
        model = User
        fields = ["id", "name", "email", "plan", "credits", "credit_limit", "ai_usage", "is_active", "date_joined", "last_login"]


class AdminUserCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["name", "email", "password", "plan", "credit_limit"]

    def create(self, validated_data):
        password = validated_data.pop("password")
        return User.objects.create_user(password=password, **validated_data)


class AdminTransactionSerializer(serializers.ModelSerializer):
    user = serializers.CharField(source="user.email", read_only=True)
    plan = serializers.CharField(source="plan.name", read_only=True, allow_null=True)

    class Meta:
        model = BillingTransaction
        fields = [
            "id", "user", "plan", "transaction_type", "description", "credits",
            "balance_before", "balance_after", "provider", "reference", "status",
            "amount_paise", "currency", "payment_id", "order_id", "created_at",
        ]


class AdminCreditLedgerSerializer(serializers.ModelSerializer):
    user = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = CreditLedger
        fields = ["id", "user", "amount", "reason", "balance_after", "created_at"]


class AdminUsageSerializer(serializers.ModelSerializer):
    user = serializers.CharField(source="user.email", read_only=True)

    class Meta:
        model = AIUsageLog
        fields = ["id", "user", "feature", "provider", "model", "tokens_used", "input_tokens", "output_tokens", "cost_credits", "estimated_provider_cost", "request_id", "status", "duration_ms", "created_at"]


class AdminAuditSerializer(serializers.ModelSerializer):
    admin = serializers.CharField(source="user.email", read_only=True, allow_null=True)

    class Meta:
        model = AuditLog
        fields = ["id", "admin", "action", "target_type", "target_id", "metadata", "ip_address", "created_at"]
