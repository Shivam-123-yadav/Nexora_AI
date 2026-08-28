from rest_framework import serializers

from apps.billing.serializers import PlanSerializer

from .models import Subscription


class SubscriptionSerializer(serializers.ModelSerializer):
    plan = PlanSerializer(read_only=True)

    class Meta:
        model = Subscription
        fields = ["id", "plan", "status", "current_period_end", "created_at"]
        read_only_fields = fields
