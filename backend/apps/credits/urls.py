from rest_framework.routers import DefaultRouter

from .views import CreditLedgerViewSet

router = DefaultRouter(trailing_slash=False)
router.register("credits/ledger", CreditLedgerViewSet, basename="credit-ledger")

urlpatterns = router.urls
