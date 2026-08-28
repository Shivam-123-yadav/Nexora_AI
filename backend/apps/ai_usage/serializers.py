from rest_framework import serializers

from .models import AIUsageLog


class AIUsageLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIUsageLog
        fields = ["id", "feature", "provider", "model", "tokens_used", "cost_credits", "created_at"]
        read_only_fields = fields


class AIUsageSummarySerializer(serializers.Serializer):
    feature = serializers.CharField()
    total_tokens = serializers.IntegerField()
    total_cost_credits = serializers.IntegerField()
    call_count = serializers.IntegerField()
