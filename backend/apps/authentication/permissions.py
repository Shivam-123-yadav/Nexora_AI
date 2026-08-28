from rest_framework.permissions import BasePermission


class IsUnauthenticated(BasePermission):
    """Used on register/login views to (optionally) block already-authed calls."""

    def has_permission(self, request, view):
        return True
