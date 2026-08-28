from django.db.models import Count, Sum
from rest_framework import mixins, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import AIUsageLog
from .serializers import AIUsageLogSerializer, AIUsageSummarySerializer


class AIUsageViewSet(mixins.ListModelMixin, viewsets.GenericViewSet):
    serializer_class = AIUsageLogSerializer
    permission_classes = [IsAuthenticated]
    filterset_fields = ["feature", "provider"]

    def get_queryset(self):
        return AIUsageLog.objects.filter(user=self.request.user)

    @action(detail=False, methods=["get"], url_path="summary")
    def summary(self, request):
        rows = (
            self.get_queryset()
            .values("feature")
            .annotate(
                total_tokens=Sum("tokens_used"),
                total_cost_credits=Sum("cost_credits"),
                call_count=Count("id"),
            )
            .order_by("-total_cost_credits")
        )
        return Response(AIUsageSummarySerializer(rows, many=True).data)
