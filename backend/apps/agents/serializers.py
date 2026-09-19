from rest_framework import serializers

from .models import Agent, AudioRecord, GeneratedImage


class AgentSerializer(serializers.ModelSerializer):
    class Meta:
        model = Agent
        fields = ["id", "name", "role", "description", "skills", "color"]

    def create(self, validated_data):
        request = self.context.get("request")
        validated_data["is_custom"] = True
        if request:
            validated_data["created_by"] = request.user
        if not validated_data.get("id"):
            from django.utils.text import slugify

            validated_data["id"] = slugify(validated_data["name"])[:60]
        return super().create(validated_data)


class RunAgentSerializer(serializers.Serializer):
    input = serializers.CharField()


class RunAgentResultSerializer(serializers.Serializer):
    result = serializers.CharField()


class GeneratedImageSerializer(serializers.ModelSerializer):
    projectId = serializers.UUIDField(source="project_id", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = GeneratedImage
        fields = ["id", "projectId", "prompt", "provider", "model", "status", "output_url", "error_message", "request_id", "cost_credits", "createdAt"]
        read_only_fields = fields


class AudioRecordSerializer(serializers.ModelSerializer):
    projectId = serializers.UUIDField(source="project_id", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = AudioRecord
        fields = ["id", "kind", "projectId", "original_filename", "input_text", "transcript", "output_reference", "provider", "model", "status", "error_message", "request_id", "cost_credits", "createdAt"]
        read_only_fields = fields
