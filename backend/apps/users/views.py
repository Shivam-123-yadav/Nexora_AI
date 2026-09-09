import secrets
from rest_framework import mixins, status, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated

from .models import APIKey, User
from .serializers import APIKeySerializer, UserSerializer


class UserViewSet(mixins.ListModelMixin, mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    """
    Read-only directory of users. Used e.g. to list organization members.
    Full profile mutation happens via /api/auth/me (see apps.authentication).
    """

    serializer_class = UserSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Non-staff users can only see members of organizations they belong to.
        user = self.request.user
        if user.is_staff:
            return User.objects.all()
        org_ids = user.memberships.values_list("organization_id", flat=True)
        return User.objects.filter(memberships__organization_id__in=org_ids).distinct()


class APIKeyViewSet(viewsets.GenericViewSet, mixins.ListModelMixin):
    serializer_class = APIKeySerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return APIKey.objects.filter(user=self.request.user, revoked_at__isnull=True)

    def create(self, request):
        raw_key = f"nx_live_{secrets.token_urlsafe(32)}"
        key = APIKey.objects.create(user=request.user, name=request.data.get("name", "Nexora API key"), prefix=raw_key[:16], key_hash=APIKey.hash_key(raw_key))
        return Response({**APIKeySerializer(key).data, "key": raw_key}, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"])
    def revoke(self, request, pk=None):
        key = self.get_object()
        key.revoked_at = __import__("django.utils.timezone", fromlist=["now"]).now()
        key.save(update_fields=["revoked_at"])
        return Response(status=status.HTTP_204_NO_CONTENT)
