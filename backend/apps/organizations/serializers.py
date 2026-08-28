from rest_framework import serializers

from apps.users.serializers import UserSerializer

from .models import Membership, Organization


class MembershipSerializer(serializers.ModelSerializer):
    user = UserSerializer(read_only=True)

    class Meta:
        model = Membership
        fields = ["id", "user", "role", "joined_at"]


class OrganizationSerializer(serializers.ModelSerializer):
    memberCount = serializers.SerializerMethodField()

    class Meta:
        model = Organization
        fields = ["id", "name", "slug", "plan", "pooled_credits", "memberCount", "created_at", "updated_at"]
        read_only_fields = ["id", "slug", "plan", "pooled_credits", "created_at", "updated_at"]

    def get_memberCount(self, obj):
        return obj.memberships.count()


class InviteMemberSerializer(serializers.Serializer):
    email = serializers.EmailField()
    role = serializers.ChoiceField(choices=["admin", "member"], default="member")
