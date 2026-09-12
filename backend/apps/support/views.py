from django.db.models import Q
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from apps.audit.services import log_action
from .models import SupportTicket, TicketMessage
from .permissions import IsSupportAdmin
from .serializers import SupportTicketCreateSerializer, SupportTicketSerializer, TicketMessageSerializer


class SupportTicketViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        queryset = SupportTicket.objects.select_related("user", "assigned_admin").prefetch_related("messages")
        if self.request.user.is_superuser:
            for field in ("status", "priority", "category", "assigned_admin_id"):
                value = self.request.query_params.get(field)
                if value:
                    queryset = queryset.filter(**{field: value})
            return queryset
        return queryset.filter(user=self.request.user)

    def get_serializer_class(self):
        return SupportTicketCreateSerializer if self.action == "create" else SupportTicketSerializer

    def perform_create(self, serializer):
        ticket = serializer.save(user=self.request.user)
        log_action(user=self.request.user, action="support.ticket.created", target=ticket, request=self.request)

    def destroy(self, request, *args, **kwargs):
        return Response({"detail": "Tickets cannot be deleted."}, status=status.HTTP_405_METHOD_NOT_ALLOWED)

    @action(detail=True, methods=["get", "post"], url_path="messages")
    def messages(self, request, pk=None):
        ticket = self.get_object()
        if request.method == "GET":
            return Response(TicketMessageSerializer(ticket.messages.all(), many=True).data)
        serializer = TicketMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        message = serializer.save(ticket=ticket, sender=request.user)
        if request.user.is_superuser and ticket.status == "open":
            SupportTicket.objects.filter(pk=ticket.pk).update(status="in_progress")
        return Response(TicketMessageSerializer(message).data, status=status.HTTP_201_CREATED)

    @action(detail=True, methods=["post"], permission_classes=[IsSupportAdmin], url_path="manage")
    def manage(self, request, pk=None):
        ticket = self.get_object()
        allowed = {key: request.data[key] for key in ("status", "priority", "category") if key in request.data}
        if "assigned_admin" in request.data:
            allowed["assigned_admin_id"] = request.data["assigned_admin"] or None
        serializer = SupportTicketSerializer(ticket, data=allowed, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        log_action(user=request.user, action="support.ticket.managed", target=ticket, metadata={"fields": list(allowed)}, request=request)
        return Response(SupportTicketSerializer(ticket).data)