from rest_framework import serializers

from .models import SupportTicket, TicketMessage


class TicketMessageSerializer(serializers.ModelSerializer):
    sender = serializers.CharField(source="sender.email", read_only=True)

    class Meta:
        model = TicketMessage
        fields = ["id", "sender", "message", "attachment_reference", "created_at"]
        read_only_fields = ["id", "sender", "created_at"]


class SupportTicketSerializer(serializers.ModelSerializer):
    user = serializers.CharField(source="user.email", read_only=True)
    assigned_admin = serializers.CharField(source="assigned_admin.email", read_only=True, allow_null=True)

    class Meta:
        model = SupportTicket
        fields = ["id", "user", "subject", "description", "category", "priority", "status", "assigned_admin", "created_at", "updated_at"]
        read_only_fields = ["id", "user", "assigned_admin", "created_at", "updated_at"]


class SupportTicketCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupportTicket
        fields = ["subject", "description", "category", "priority"]