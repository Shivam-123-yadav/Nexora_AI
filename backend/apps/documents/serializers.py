from rest_framework import serializers

from common.utils import human_readable_size

from .models import Document
from apps.projects.models import Project


class DocumentSerializer(serializers.ModelSerializer):
    size = serializers.SerializerMethodField()
    uploadedAt = serializers.DateTimeField(source="uploaded_at", read_only=True)
    projectId = serializers.UUIDField(source="project_id", read_only=True)

    class Meta:
        model = Document
        fields = ["id", "name", "type", "size", "uploadedAt", "status", "projectId"]
        read_only_fields = ["id", "type", "size", "uploadedAt", "status"]

    def get_size(self, obj):
        return human_readable_size(obj.size_bytes)


class DocumentUploadSerializer(serializers.ModelSerializer):
    projectId = serializers.UUIDField(write_only=True, required=False, allow_null=True)
    class Meta:
        model = Document
        fields = ["file", "projectId"]

    def create(self, validated_data):
        file_obj = validated_data["file"]
        project_id = validated_data.pop("projectId", None)
        project = None
        if project_id:
            project = Project.objects.filter(id=project_id, owner=self.context["request"].user).first()
            if project is None:
                raise serializers.ValidationError({"projectId": "Project not found."})
        return Document.objects.create(
            user=self.context["request"].user,
            name=file_obj.name,
            file=file_obj,
            project=project,
        )


class AskQuestionSerializer(serializers.Serializer):
    question = serializers.CharField()


class AskAnswerSerializer(serializers.Serializer):
    answer = serializers.CharField()
