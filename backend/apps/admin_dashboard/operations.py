import csv
from datetime import timedelta

from django.http import HttpResponse
from django.utils import timezone
from rest_framework import status
from rest_framework import serializers
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.audit.models import AuditLog
from apps.notifications.models import Notification
from apps.security.models import SecurityEvent
from apps.support.models import SupportTicket
from apps.support.serializers import SupportTicketSerializer
from apps.users.models import User
from .models import MaintenanceSetting
from .permissions import IsSuperUser


class AdminOperationsBase:
    permission_classes = [IsAuthenticated, IsSuperUser]


class AdminNotificationView(AdminOperationsBase, APIView):
    def get(self, request):
        return Response({"results": list(Notification.objects.select_related("user").values("id", "user__email", "title", "message", "type", "is_read", "created_at")[:100])})

    def post(self, request):
        audience = request.data.get("audience", "all")
        users = User.objects.filter(is_active=True)
        if audience in {"free", "pro", "power"}:
            users = users.filter(plan=audience)
        elif audience == "selected":
            users = users.filter(id__in=request.data.get("user_ids", []))
        title, message = request.data.get("title", "").strip(), request.data.get("message", "").strip()
        if not title or not message:
            return Response({"detail": "Title and message are required."}, status=400)
        rows = [Notification(user=user, title=title, message=message, type=request.data.get("type", "system"), action_url=request.data.get("action_url", ""), metadata={"announcement": True}) for user in users.iterator()]
        Notification.objects.bulk_create(rows, batch_size=500)
        return Response({"created": len(rows)}, status=status.HTTP_201_CREATED)


class AdminSupportView(AdminOperationsBase, ListAPIView):
    serializer_class = SupportTicketSerializer
    def get_queryset(self):
        queryset = SupportTicket.objects.select_related("user", "assigned_admin").order_by("-updated_at")
        for field in ("status", "priority", "category", "assigned_admin_id"):
            value = self.request.query_params.get(field)
            if value:
                queryset = queryset.filter(**{field: value})
        return queryset

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        page = response.data
        response.data = {"summary": {"open": SupportTicket.objects.filter(status="open").count(), "high_priority": SupportTicket.objects.filter(priority__in=("high", "urgent")).exclude(status__in=("resolved", "closed")).count(), "unassigned": SupportTicket.objects.filter(assigned_admin__isnull=True).exclude(status__in=("resolved", "closed")).count(), "resolved": SupportTicket.objects.filter(status="resolved").count()}, "results": page}
        return response


class AdminSecurityView(AdminOperationsBase, ListAPIView):
    class SecurityEventSerializer(serializers.ModelSerializer):
        user = serializers.CharField(source="user.email", read_only=True, allow_null=True)

        class Meta:
            model = SecurityEvent
            fields = ["id", "user", "event", "status", "metadata", "ip_address", "created_at"]

    serializer_class = SecurityEventSerializer
    def get_queryset(self):
        queryset = SecurityEvent.objects.select_related("user").order_by("-created_at")
        for field in ("event", "status", "user_id"):
            value = self.request.query_params.get(field)
            if value:
                queryset = queryset.filter(**{field: value})
        return queryset

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        page = response.data
        response.data = {"rule_based_alerts": ["Multiple failed login attempts detected."] if SecurityEvent.objects.filter(event="login", status="failure", created_at__gte=timezone.now() - timedelta(hours=1)).count() >= 5 else [], "results": page}
        return response


class AdminMaintenanceView(AdminOperationsBase, APIView):
    def get(self, request):
        setting = MaintenanceSetting.current()
        return Response({"enabled": setting.enabled, "message": setting.message, "updated_at": setting.updated_at})

    def patch(self, request):
        setting = MaintenanceSetting.current()
        setting.enabled = bool(request.data.get("enabled", setting.enabled))
        setting.message = str(request.data.get("message", setting.message))[:500]
        setting.save(update_fields=["enabled", "message", "updated_at"])
        return self.get(request)


class AdminAuditExportView(AdminOperationsBase, APIView):
    def get(self, request):
        response = HttpResponse(content_type="text/csv")
        response["Content-Disposition"] = 'attachment; filename="nexora-audit-logs.csv"'
        writer = csv.writer(response)
        writer.writerow(["admin", "action", "target_type", "target_id", "created_at"])
        for row in AuditLog.objects.select_related("user").order_by("-created_at")[:10000]:
            writer.writerow([row.user.email if row.user else "", row.action, row.target_type, row.target_id, row.created_at])
        return response