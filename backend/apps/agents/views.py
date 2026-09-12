import logging

import httpx
from django.conf import settings
from rest_framework import viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.credits.services import CreditService
from common.exceptions import GenerationFailedError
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
        feature = "image" if agent.id == "creative" else "research" if agent.id == "research" else "agents"
        cost = CreditService.feature_cost(feature)
        reference = f"{feature}:agent:{agent.id}:{request.request_id}"
        CreditService.deduct_credits(request.user, cost, f"{agent.name} generation", reference=reference)
        try:
            result = run_agent(agent, serializer.validated_data["input"])
        except GenerationFailedError:
            CreditService.refund_credits(
                request.user,
                cost,
                f"Refund for failed {agent.name} generation",
                reference=f"{reference}:refund",
            )
            raise
        return Response(RunAgentResultSerializer({"result": result}).data)


@api_view(["POST"])
@permission_classes([IsAuthenticated])
def create_video(request):
    """Proxy video generation requests to the FastAPI ai-service."""
    prompt = (request.data.get("prompt") or "").strip()
    if not prompt:
        return Response({"error": "Prompt is required."}, status=400)

    payload = {
        "prompt": prompt,
        "provider": request.data.get("provider") or None,
        "duration_seconds": int(request.data.get("duration_seconds", 5) or 5),
        "ratio": request.data.get("ratio") or None,
    }

    headers = {}
    if settings.AI_SERVICE_API_KEY:
        headers["Authorization"] = f"Bearer {settings.AI_SERVICE_API_KEY}"

    cost = CreditService.feature_cost("video")
    reference = f"video:{request.request_id}"
    CreditService.deduct_credits(request.user, cost, "Video generation", reference=reference)

    try:
        response = httpx.post(
            f"{settings.AI_SERVICE_BASE_URL}/api/v1/video/generate",
            json=payload,
            headers=headers,
            timeout=60.0,
        )
        response.raise_for_status()
        return Response(response.json())
    except httpx.ConnectError as e:
        CreditService.refund_credits(request.user, cost, "Refund for failed video generation", reference=f"{reference}:refund")
        logger = logging.getLogger(__name__)
        logger.error(f"AI service connection failed: {e}")
        return Response(
            {"error": f"AI service unavailable: {str(e)}"},
            status=503,
        )
    except httpx.HTTPStatusError as e:
        CreditService.refund_credits(request.user, cost, "Refund for failed video generation", reference=f"{reference}:refund")
        logger = logging.getLogger(__name__)
        logger.error(f"AI service error: {e.response.status_code} {e.response.text}")
        try:
            payload = e.response.json()
            error_payload = payload.get("error", {}) if isinstance(payload, dict) else {}
            message = error_payload.get("message") or e.response.text
            code = error_payload.get("code") or "ai_service_error"

            # Surface provider-side failures as a client error instead of a raw
            # upstream 502/501 so the frontend can show a meaningful message.
            if e.response.status_code in {501, 502}:
                return Response({"error": message, "code": code}, status=400)

            return Response({"error": message, "code": code}, status=e.response.status_code)
        except Exception:
            return Response(
                {"error": e.response.text or f"AI service error: {e.response.status_code}"},
                status=400,
            )
    except Exception as e:
        CreditService.refund_credits(request.user, cost, "Refund for failed video generation", reference=f"{reference}:refund")
        logger = logging.getLogger(__name__)
        logger.error(f"Video generation error: {e}")
        return Response(
            {"error": f"Video generation error: {str(e)}"},
            status=500,
        )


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
