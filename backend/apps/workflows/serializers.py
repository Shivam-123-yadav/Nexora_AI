from rest_framework import serializers

from .models import Workflow, WorkflowRun


class WorkflowRunSerializer(serializers.ModelSerializer):
    class Meta:
        model = WorkflowRun
        fields = ["id", "status", "result", "started_at", "finished_at"]
        read_only_fields = fields


class WorkflowSerializer(serializers.ModelSerializer):
    class Meta:
        model = Workflow
        fields = ["id", "name", "description", "steps", "status", "created_at", "updated_at"]
        read_only_fields = ["id", "created_at", "updated_at"]
