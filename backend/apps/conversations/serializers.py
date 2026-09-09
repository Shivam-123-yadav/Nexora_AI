from rest_framework import serializers

from .models import ChatMessage, ChatThread


class ChatMessageSerializer(serializers.ModelSerializer):
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = ChatMessage
        fields = ["id", "role", "content", "agent", "createdAt"]
        read_only_fields = ["id", "createdAt"]


class ChatThreadSerializer(serializers.ModelSerializer):
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)
    preview = serializers.SerializerMethodField()
    projectId = serializers.UUIDField(source="project_id", read_only=True)

    class Meta:
        model = ChatThread
        fields = ["id", "title", "updatedAt", "preview", "pinned", "projectId"]
        read_only_fields = ["id", "updatedAt", "preview"]

    def get_preview(self, obj):
        from common.utils import truncate

        last = obj.messages.order_by("-created_at").first()
        return truncate(last.content, 80) if last else ""


class SendMessageSerializer(serializers.Serializer):
    content = serializers.CharField()
    documentId = serializers.UUIDField(required=False, allow_null=True)
