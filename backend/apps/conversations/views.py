from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from django.utils import timezone

from .models import ChatThread
from .serializers import ChatMessageSerializer, ChatThreadSerializer, SendMessageSerializer
from .services import append_assistant_reply, append_user_message, recent_chat_history
from apps.credits.services import CreditService
from common.exceptions import GenerationFailedError
from apps.documents.models import Document
from apps.projects.models import Project


class ChatThreadViewSet(viewsets.ModelViewSet):
    """
    /api/chats                       -> list/create threads
    /api/chats/{id}/messages  [GET]  -> list messages
    /api/chats/{id}/messages  [POST] -> send a message, get assistant reply back
    """

    serializer_class = ChatThreadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        # Only return non-deleted chats
        queryset = ChatThread.objects.filter(user=self.request.user, is_deleted=False)
        project_id = self.request.query_params.get("projectId")
        if project_id:
            queryset = queryset.filter(project_id=project_id)
        return queryset

    def perform_create(self, serializer):
        project_id = self.request.data.get("projectId")
        project = None
        if project_id:
            project = Project.objects.filter(id=project_id, owner=self.request.user).first()
            if project is None:
                from rest_framework.exceptions import ValidationError

                raise ValidationError({"projectId": "Project not found."})
        serializer.save(user=self.request.user, project=project)

    def destroy(self, request, *args, **kwargs):
        """Soft delete: mark as deleted instead of actually removing from database."""
        instance = self.get_object()
        instance.is_deleted = True
        instance.deleted_at = timezone.now()
        instance.save()
        return Response(status=204)

    @action(detail=True, methods=["post"], url_path="restore")
    def restore(self, request, pk=None):
        """Restore a soft-deleted chat."""
        thread = self.get_object()
        if not thread.is_deleted:
            return Response({"detail": "Chat is not deleted"}, status=400)
        thread.is_deleted = False
        thread.deleted_at = None
        thread.save()
        return Response(ChatThreadSerializer(thread).data)

    @action(detail=True, methods=["get", "post"], url_path="messages")
    def messages(self, request, pk=None):
        thread = self.get_object()

        if request.method == "GET":
            return Response(ChatMessageSerializer(thread.messages.all(), many=True).data)

        serializer = SendMessageSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        content = serializer.validated_data["content"]
        document = None
        document_id = serializer.validated_data.get("documentId")
        if document_id:
            document = Document.objects.filter(id=document_id, user=request.user, project=thread.project).first()
            if document is None:
                return Response({"documentId": ["Document not found."]}, status=400)

        cost = CreditService.feature_cost("chat")
        reference = f"chat:{thread.id}:{request.request_id}"
        CreditService.deduct_credits(request.user, cost, "Chat generation", reference=reference)
        history = recent_chat_history(thread)
        append_user_message(thread, content)
        try:
            assistant_message = append_assistant_reply(
                thread,
                content,
                document=document,
                user=request.user,
                request_id=request.request_id,
                cost_credits=cost,
                history=history,
            )
        except GenerationFailedError:
            CreditService.refund_credits(
                request.user,
                cost,
                "Refund for failed chat generation",
                reference=f"{reference}:refund",
            )
            raise
        thread.save()  # bumps updated_at via auto_now
        return Response(ChatMessageSerializer(assistant_message).data, status=201)
