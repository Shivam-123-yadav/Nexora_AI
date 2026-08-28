from rest_framework.routers import DefaultRouter

from .views import AIUsageViewSet

router = DefaultRouter(trailing_slash=False)
router.register("ai-usage", AIUsageViewSet, basename="ai-usage")

urlpatterns = router.urls
