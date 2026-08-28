from rest_framework import serializers

from .models import Agent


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
