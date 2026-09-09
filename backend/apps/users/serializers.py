from rest_framework import serializers

from .models import APIKey, User


class UserSerializer(serializers.ModelSerializer):
    """Mirrors frontend/src/types/index.ts `User` exactly (camelCase fields)."""

    creditLimit = serializers.IntegerField(source="credit_limit", read_only=True)
    avatarColor = serializers.CharField(source="avatar_color", read_only=True)

    class Meta:
        model = User
        fields = ["id", "name", "email", "plan", "credits", "creditLimit", "avatarColor"]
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
