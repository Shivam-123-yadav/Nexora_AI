from rest_framework.routers import DefaultRouter

from .views import ChatThreadViewSet

router = DefaultRouter(trailing_slash=False)
router.register("chats", ChatThreadViewSet, basename="chat")

urlpatterns = router.urls
