from rest_framework.permissions import SAFE_METHODS, BasePermission

from common.constants import MEMBERSHIP_ADMIN, MEMBERSHIP_OWNER


class IsOrgMember(BasePermission):
    def has_object_permission(self, request, view, obj):
        return obj.memberships.filter(user=request.user).exists()


class IsOrgAdmin(BasePermission):
    """Owners/admins can write; any member can read."""

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return obj.memberships.filter(user=request.user).exists()
        return obj.memberships.filter(user=request.user, role__in=[MEMBERSHIP_OWNER, MEMBERSHIP_ADMIN]).exists()
