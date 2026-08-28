from rest_framework import serializers

from common.utils import human_readable_size

from .models import Document


class DocumentSerializer(serializers.ModelSerializer):
    size = serializers.SerializerMethodField()
    uploadedAt = serializers.DateTimeField(source="uploaded_at", read_only=True)

    class Meta:
        model = Document
        fields = ["id", "name", "type", "size", "uploadedAt", "status"]
        read_only_fields = ["id", "type", "size", "uploadedAt", "status"]

    def get_size(self, obj):
        return human_readable_size(obj.size_bytes)


class DocumentUploadSerializer(serializers.ModelSerializer):
    class Meta:
        model = Document
        fields = ["file"]

    def create(self, validated_data):
        file_obj = validated_data["file"]
        return Document.objects.create(
            user=self.context["request"].user,
            name=file_obj.name,
            file=file_obj,
        )


class AskQuestionSerializer(serializers.Serializer):
    question = serializers.CharField()


class AskAnswerSerializer(serializers.Serializer):
    answer = serializers.CharField()
