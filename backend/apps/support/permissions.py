from rest_framework.permissions import BasePermission


class IsSupportAdmin(BasePermission):
    message = "Superuser access is required."

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_superuser)