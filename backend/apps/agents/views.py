import httpx
from django.conf import settings
from rest_framework import viewsets
from rest_framework.decorators import action, api_view, permission_classes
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


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def execute_code(request):
    """Proxy code execution requests to the AI service."""
    import logging
    
    logger = logging.getLogger(__name__)
    code = request.data.get("code", "")
    language = request.data.get("language", "python")

    if not code:
        return Response({"output": "", "error": "No code provided"}, status=400)

    try:
        # Build auth header
        headers = {}
        if settings.AI_SERVICE_API_KEY:
            headers["Authorization"] = f"Bearer {settings.AI_SERVICE_API_KEY}"
        
        response = httpx.post(
            f"{settings.AI_SERVICE_BASE_URL}/api/v1/coding/execute",
            json={"code": code, "language": language},
            headers=headers,
            timeout=15.0,
        )
        response.raise_for_status()
        return Response(response.json())
    except httpx.ConnectError as e:
        logger.error(f"AI service connection failed: {e}")
        return Response(
            {"output": "", "error": f"AI service unavailable: {str(e)}"}, 
            status=503
        )
    except httpx.HTTPStatusError as e:
        logger.error(f"AI service error: {e.response.status_code} {e.response.text}")
        return Response(
            {"output": "", "error": f"AI service error: {e.response.status_code}"}, 
            status=e.response.status_code
        )
    except Exception as e:
        logger.error(f"Code execution error: {e}")
        return Response(
            {"output": "", "error": f"Execution error: {str(e)}"}, 
            status=500
        )
