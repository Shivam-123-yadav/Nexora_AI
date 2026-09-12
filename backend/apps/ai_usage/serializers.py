from rest_framework import serializers

from .models import AIUsageLog


class AIUsageLogSerializer(serializers.ModelSerializer):
    class Meta:
        model = AIUsageLog
        fields = ["id", "feature", "provider", "model", "tokens_used", "input_tokens", "output_tokens", "cost_credits", "estimated_provider_cost", "request_id", "status", "duration_ms", "created_at"]
        read_only_fields = fields


class AIUsageSummarySerializer(serializers.Serializer):
    feature = serializers.CharField()
    total_tokens = serializers.IntegerField()
    total_cost_credits = serializers.IntegerField()
    call_count = serializers.IntegerField()
