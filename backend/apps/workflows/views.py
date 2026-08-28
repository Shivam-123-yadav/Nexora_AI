from rest_framework import viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Workflow
from .serializers import WorkflowRunSerializer, WorkflowSerializer
from .services import start_workflow_run


class WorkflowViewSet(viewsets.ModelViewSet):
    serializer_class = WorkflowSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Workflow.objects.filter(owner=self.request.user)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["post"], url_path="run")
    def run(self, request, pk=None):
        workflow = self.get_object()
        run = start_workflow_run(workflow)
        return Response(WorkflowRunSerializer(run).data, status=202)

    @action(detail=True, methods=["get"], url_path="runs")
    def runs(self, request, pk=None):
        workflow = self.get_object()
        return Response(WorkflowRunSerializer(workflow.runs.all(), many=True).data)
