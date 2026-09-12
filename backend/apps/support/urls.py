from rest_framework.routers import DefaultRouter

from .views import SupportTicketViewSet

router = DefaultRouter(trailing_slash=False)
router.register("support/tickets", SupportTicketViewSet, basename="support-ticket")
urlpatterns = router.urls