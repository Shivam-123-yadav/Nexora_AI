from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import AgentViewSet, audio_records, create_video, execute_code, images

router = DefaultRouter(trailing_slash=False)
router.register("agents", AgentViewSet, basename="agent")

urlpatterns = [
    path("agents/coding/execute", execute_code, name="code-execute"),
    path("video/generate", create_video, name="video-generate"),
    path("images", images, name="images"),
    path("audio", audio_records, name="audio-records"),
    *router.urls,
]
