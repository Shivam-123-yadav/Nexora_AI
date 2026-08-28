from rest_framework import mixins, viewsets
from rest_framework.permissions import IsAuthenticated

from .models import User
from .serializers import UserSerializer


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
