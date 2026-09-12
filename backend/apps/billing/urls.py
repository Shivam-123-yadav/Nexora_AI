from django.urls import path

from .views import BalanceView, ChangePlanView, CheckoutView, PlanListView, TransactionListView
from .webhooks import payment_webhook

urlpatterns = [
    path("balance", BalanceView.as_view(), name="billing-balance"),
    path("transactions", TransactionListView.as_view(), name="billing-transactions"),
    path("plan", ChangePlanView.as_view(), name="billing-change-plan"),
    path("checkout", CheckoutView.as_view(), name="billing-checkout"),
    path("plans", PlanListView.as_view(), name="billing-plans"),
    path("webhook", payment_webhook, name="billing-webhook"),
]
