import logging

import httpx
from django.conf import settings
from rest_framework import viewsets
from rest_framework.decorators import action, api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response

from apps.credits.services import CreditService
from apps.projects.models import Project
from common.validators import validate_audio_extension, validate_audio_size
from common.exceptions import GenerationFailedError
from apps.ai_usage.services import record_usage
from .models import Agent, AudioRecord, GeneratedImage
from .serializers import AgentSerializer, AudioRecordSerializer, GeneratedImageSerializer, RunAgentResultSerializer, RunAgentSerializer
from .services import run_agent


logger = logging.getLogger(__name__)


def _record_image_usage(**kwargs):
    try:
        record_usage(**kwargs)
    except Exception as exc:  # noqa: BLE001
        logging.getLogger(__name__).warning("image usage logging failed (%s)", type(exc).__name__)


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


        def _record_image_usage(**kwargs):
            try:
                record_usage(**kwargs)
            except Exception as exc:  # noqa: BLE001
                logger.warning("image usage logging failed (%s)", type(exc).__name__)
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


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def images(request):
    if request.method == "GET":
        queryset = GeneratedImage.objects.filter(user=request.user)
        project_id = request.query_params.get("projectId")
        if project_id:
            queryset = queryset.filter(project_id=project_id)
        return Response(GeneratedImageSerializer(queryset[:50], many=True).data)

    prompt = (request.data.get("prompt") or "").strip()
    if not prompt:
        return Response({"error": "Prompt is required."}, status=400)

    request_id = request.request_id
    existing = GeneratedImage.objects.filter(user=request.user, request_id=request_id).first()
    if existing:
        return Response(GeneratedImageSerializer(existing).data, status=200)

    project = None
    project_id = request.data.get("projectId")
    if project_id:
        project = Project.objects.filter(id=project_id, owner=request.user).first()
        if project is None:
            return Response({"projectId": "Project not found."}, status=400)

    cost = CreditService.feature_cost("image")
    reference = f"image:{request_id}"
    CreditService.deduct_credits(request.user, cost, "Image generation", reference=reference)
    record = GeneratedImage.objects.create(
        user=request.user,
        project=project,
        prompt=prompt,
        status="processing",
        request_id=request_id,
        cost_credits=cost,
    )
    try:
        response = httpx.post(
            f"{settings.AI_SERVICE_BASE_URL}/api/v1/image/generate",
            json={
                "prompt": prompt,
                "provider": request.data.get("provider") or None,
                "size": request.data.get("size") or "1024x1024",
                "n": 1,
            },
            headers={"Authorization": f"Bearer {settings.AI_SERVICE_API_KEY}"},
            timeout=180.0,
        )
        response.raise_for_status()
        payload = response.json()
        urls = payload.get("urls") or []
        if not urls:
            raise ValueError("No image was returned.")
        record.provider = payload.get("provider", "unknown")
        record.model = payload.get("model", "unknown")
        record.output_url = urls[0]
        record.status = "completed"
        record.save(update_fields=["provider", "model", "output_url", "status"])
        _record_image_usage(
            user=request.user,
            feature="image",
            provider=record.provider,
            model=record.model,
            status="succeeded",
            cost_credits=cost,
            request_id=request_id,
        )
        return Response(GeneratedImageSerializer(record).data, status=201)
    except Exception as exc:  # noqa: BLE001
        record.status = "failed"
        record.error_message = "Image generation failed. Please try again."
        record.save(update_fields=["status", "error_message"])
        CreditService.refund_credits(
            request.user,
            cost,
            "Refund for failed image generation",
            reference=f"{reference}:refund",
        )
        _record_image_usage(
            user=request.user,
            feature="image",
            provider=payload.get("provider", "unknown") if "payload" in locals() and isinstance(payload, dict) else "unknown",
            model=payload.get("model", "unknown") if "payload" in locals() and isinstance(payload, dict) else "unknown",
            status="failed",
            cost_credits=cost,
            request_id=request_id,
        )
        return Response(GeneratedImageSerializer(record).data, status=502)


@api_view(["GET", "POST"])
@permission_classes([IsAuthenticated])
def audio_records(request):
    if request.method == "GET":
        queryset = AudioRecord.objects.filter(user=request.user)
        project_id = request.query_params.get("projectId")
        if project_id:
            queryset = queryset.filter(project_id=project_id)
        return Response(AudioRecordSerializer(queryset[:50], many=True).data)

    kind = request.data.get("kind", "").strip().lower()
    if kind not in {"stt", "tts"}:
        return Response({"kind": "Choose stt or tts."}, status=400)
    request_id = request.request_id
    existing = AudioRecord.objects.filter(user=request.user, request_id=request_id).first()
    if existing:
        return Response(AudioRecordSerializer(existing).data, status=200)

    project = None
    project_id = request.data.get("projectId")
    if project_id:
        project = Project.objects.filter(id=project_id, owner=request.user).first()
        if project is None:
            return Response({"projectId": "Project not found."}, status=400)

    source_file = request.FILES.get("file") if kind == "stt" else None
    text = (request.data.get("text") or "").strip() if kind == "tts" else ""
    if kind == "stt" and source_file is None:
        return Response({"file": "An audio file is required."}, status=400)
    if kind == "stt":
        try:
            validate_audio_extension(source_file)
            validate_audio_size(source_file)
        except Exception as exc:  # noqa: BLE001
            return Response({"file": str(exc)}, status=400)
    if kind == "tts" and not text:
        return Response({"text": "Text is required."}, status=400)

    cost = CreditService.feature_cost("audio")
    reference = f"audio:{kind}:{request_id}"
    CreditService.deduct_credits(request.user, cost, f"Audio {kind} generation", reference=reference)
    record = None
    try:
        record = AudioRecord.objects.create(
            user=request.user,
            project=project,
            kind=kind,
            source_file=source_file,
            original_filename=source_file.name if source_file else "",
            input_text=text,
            status="processing",
            request_id=request_id,
            cost_credits=cost,
        )
        if kind == "stt":
            audio_url = f"{settings.DOCUMENT_MEDIA_BASE_URL.rstrip('/')}{record.source_file.url}"
            upstream = httpx.post(
                f"{settings.AI_SERVICE_BASE_URL}/api/v1/audio/transcribe",
                json={"audio_url": audio_url},
                headers={"Authorization": f"Bearer {settings.AI_SERVICE_API_KEY}"},
                timeout=180.0,
            )
        else:
            upstream = httpx.post(
                f"{settings.AI_SERVICE_BASE_URL}/api/v1/audio/speech",
                json={"text": text},
                headers={"Authorization": f"Bearer {settings.AI_SERVICE_API_KEY}"},
                timeout=120.0,
            )
        upstream.raise_for_status()
        payload = upstream.json()
        record.provider = payload.get("provider", "unknown")
        record.model = payload.get("model", kind)
        if kind == "stt":
            record.transcript = payload.get("text", "")
            if not record.transcript:
                raise ValueError("No transcript was returned.")
        else:
            record.output_reference = payload.get("audio_url", "")
            if not record.output_reference:
                raise ValueError("No audio output was returned.")
        record.status = "completed"
        record.save(update_fields=["provider", "model", "transcript", "output_reference", "status"])
        _record_audio_usage(request.user, record, "succeeded")
        return Response(AudioRecordSerializer(record).data, status=201)
    except Exception as exc:  # noqa: BLE001
        if record is None:
            CreditService.refund_credits(request.user, cost, f"Refund for failed audio {kind}", reference=f"{reference}:refund")
        else:
            record.status = "failed"
            record.error_message = "Audio processing failed. Please try again."
            record.save(update_fields=["status", "error_message"])
            CreditService.refund_credits(request.user, cost, f"Refund for failed audio {kind}", reference=f"{reference}:refund")
            _record_audio_usage(request.user, record, "failed")
        logger.warning("audio request failed (%s)", type(exc).__name__)
        if record is None:
            return Response({"error": "Audio processing failed. Please try again."}, status=502)
        return Response(AudioRecordSerializer(record).data, status=502)


def _record_audio_usage(user, record, status):
    _record_image_usage(
        user=user,
        feature="audio",
        provider=record.provider or "unknown",
        model=record.model or record.kind,
        status=status,
        cost_credits=record.cost_credits,
        request_id=record.request_id,
    )
