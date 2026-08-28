from rest_framework import mixins, viewsets
from rest_framework.permissions import IsAuthenticated

from .models import CreditLedger
from .serializers import CreditLedgerSerializer


class CreditLedgerViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    """GET /api/credits/ledger -> the user's own credit history."""

    serializer_class = CreditLedgerSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return CreditLedger.objects.filter(user=self.request.user)
