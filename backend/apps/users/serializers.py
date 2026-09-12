from rest_framework import serializers

from .models import APIKey, User


class UserSerializer(serializers.ModelSerializer):
    """Mirrors frontend/src/types/index.ts `User` exactly (camelCase fields)."""

    plan = serializers.SerializerMethodField(read_only=True)
    planId = serializers.CharField(source="plan", read_only=True)
    creditLimit = serializers.IntegerField(source="credit_limit", read_only=True)
    avatarColor = serializers.CharField(source="avatar_color", read_only=True)
    isSuperuser = serializers.BooleanField(source="is_superuser", read_only=True)

    def get_plan(self, obj):
        return obj.get_plan_display()

    class Meta:
        model = User
        fields = ["id", "name", "email", "plan", "planId", "credits", "creditLimit", "avatarColor", "isSuperuser"]
        read_only_fields = fields


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["name", "avatar_color"]


class APIKeySerializer(serializers.ModelSerializer):
    class Meta:
        model = APIKey
        fields = ["id", "name", "prefix", "created_at", "revoked_at"]
        read_only_fields = fields
