from rest_framework.routers import DefaultRouter

from .views import APIKeyViewSet, UserViewSet

router = DefaultRouter(trailing_slash=False)
router.register("users", UserViewSet, basename="user")
router.register("api-keys", APIKeyViewSet, basename="api-key")

urlpatterns = router.urls
