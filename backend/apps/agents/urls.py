from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import AgentViewSet, execute_code

router = DefaultRouter(trailing_slash=False)
router.register("agents", AgentViewSet, basename="agent")

urlpatterns = [
    path("agents/coding/execute", execute_code, name="code-execute"),
    *router.urls,
]
