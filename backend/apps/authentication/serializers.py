from django.contrib.auth import authenticate
from rest_framework import serializers

from apps.users.models import User
from apps.users.serializers import UserSerializer
from apps.security.services import record_event


class RegisterSerializer(serializers.Serializer):
    name = serializers.CharField(max_length=150)
    email = serializers.EmailField()
    password = serializers.CharField(min_length=8, write_only=True)

    def validate_email(self, value):
        value = value.lower().strip()
        if User.objects.filter(email=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def create(self, validated_data):
        return User.objects.create_user(
            email=validated_data["email"],
            password=validated_data["password"],
            name=validated_data["name"],
        )


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get("request"),
            username=attrs["email"].lower().strip(),
            password=attrs["password"],
        )
        if user is None:
            candidate = User.objects.filter(email=attrs["email"].lower().strip()).first()
            record_event("login", "failure", user=candidate, request=self.context.get("request"), metadata={"reason": "invalid_credentials"})
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active:
            record_event("login", "blocked", user=user, request=self.context.get("request"), metadata={"reason": "inactive_account"})
            raise serializers.ValidationError("This account has been deactivated.")
        attrs["user"] = user
        return attrs


class AuthResponseSerializer(serializers.Serializer):
    """Shape returned to the frontend: matches authService login()/register()."""

    user = UserSerializer()
    token = serializers.CharField()
    refresh = serializers.CharField(required=False)
