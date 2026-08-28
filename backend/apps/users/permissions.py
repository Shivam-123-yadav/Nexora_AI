from rest_framework.permissions import BasePermission


class IsSelf(BasePermission):
    """Allow access only to the user's own account record."""

    def has_object_permission(self, request, view, obj):
        return obj == request.user


class IsAdminUser(BasePermission):
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_staff)
