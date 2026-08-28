from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from .models import Project
from .permissions import IsProjectOwner
from .serializers import ProjectSerializer


class ProjectViewSet(viewsets.ModelViewSet):
    serializer_class = ProjectSerializer
    permission_classes = [IsAuthenticated, IsProjectOwner]
    filterset_fields = ["tag", "organization"]
    search_fields = ["name", "description"]
    ordering_fields = ["updated_at", "created_at", "name"]

    def get_queryset(self):
        user = self.request.user
        return Project.objects.filter(owner=user).order_by("-updated_at")

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)
