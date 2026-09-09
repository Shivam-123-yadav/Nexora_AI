from rest_framework import serializers

from .models import Project


class ProjectSerializer(serializers.ModelSerializer):
    tasksDone = serializers.IntegerField(source="tasks_done")
    tasksTotal = serializers.IntegerField(source="tasks_total")
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)
    instructions = serializers.CharField(required=False, allow_blank=True)
    chatCount = serializers.SerializerMethodField()
    documentCount = serializers.SerializerMethodField()

    class Meta:
        model = Project
        fields = ["id", "name", "description", "instructions", "tag", "tasksDone", "tasksTotal", "updatedAt", "chatCount", "documentCount"]
        read_only_fields = ["id", "updatedAt"]

    def get_chatCount(self, obj):
        return obj.chat_threads.count()

    def get_documentCount(self, obj):
        return obj.documents.count()
