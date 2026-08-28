from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import ChatThread
from .serializers import ChatMessageSerializer, ChatThreadSerializer, SendMessageSerializer
from .services import append_assistant_reply, append_user_message
from apps.documents.models import Document


class ChatThreadViewSet(viewsets.ModelViewSet):
    """
    /api/chats                       -> list/create threads
    /api/chats/{id}/messages  [GET]  -> list messages
    /api/chats/{id}/messages  [POST] -> send a message, get assistant reply back
    """

    serializer_class = ChatThreadSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return ChatThread.objects.filter(user=self.request.user)

    def perform_create(self, serializer):
        serializer.save(user=self.request.user)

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
            document = Document.objects.filter(id=document_id, user=request.user).first()
            if document is None:
                return Response({"documentId": ["Document not found."]}, status=400)

        append_user_message(thread, content)
        assistant_message = append_assistant_reply(thread, content, document=document)
        thread.save()  # bumps updated_at via auto_now
        return Response(ChatMessageSerializer(assistant_message).data, status=201)
