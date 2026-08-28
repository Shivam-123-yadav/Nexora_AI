from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from .models import Agent
from .serializers import AgentSerializer, RunAgentResultSerializer, RunAgentSerializer
from .services import run_agent


class AgentViewSet(viewsets.ModelViewSet):
    serializer_class = AgentSerializer

    def get_permissions(self):
        if self.action in ["list", "retrieve"]:
            return [AllowAny()]
        return [IsAuthenticated()]

    def get_queryset(self):
        user = self.request.user
        if user.is_authenticated:
            org_ids = user.memberships.values_list("organization_id", flat=True)
            from django.db.models import Q

            return Agent.objects.filter(Q(is_custom=False) | Q(organization_id__in=org_ids) | Q(created_by=user))
        return Agent.objects.filter(is_custom=False)

    @action(detail=True, methods=["post"], url_path="run", permission_classes=[IsAuthenticated])
    def run(self, request, pk=None):
        agent = self.get_object()
        serializer = RunAgentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = run_agent(agent, serializer.validated_data["input"])
        return Response(RunAgentResultSerializer({"result": result}).data)
