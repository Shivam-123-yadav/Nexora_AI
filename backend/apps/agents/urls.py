from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import AgentViewSet, create_video, execute_code

router = DefaultRouter(trailing_slash=False)
router.register("agents", AgentViewSet, basename="agent")

urlpatterns = [
    path("agents/coding/execute", execute_code, name="code-execute"),
    path("video/generate", create_video, name="video-generate"),
    *router.urls,
]
