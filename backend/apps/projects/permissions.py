from rest_framework.permissions import SAFE_METHODS, BasePermission


class IsProjectOwner(BasePermission):
    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return obj.owner == request.user or (
                obj.organization and obj.organization.memberships.filter(user=request.user).exists()
            )
        return obj.owner == request.user
