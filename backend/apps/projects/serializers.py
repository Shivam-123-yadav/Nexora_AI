from rest_framework import serializers

from .models import Project


class ProjectSerializer(serializers.ModelSerializer):
    tasksDone = serializers.IntegerField(source="tasks_done")
    tasksTotal = serializers.IntegerField(source="tasks_total")
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = Project
        fields = ["id", "name", "description", "tag", "tasksDone", "tasksTotal", "updatedAt"]
        read_only_fields = ["id", "updatedAt"]
