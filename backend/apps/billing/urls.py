from django.urls import path

from .views import (
    BalanceView,
    ChangePlanView,
    CheckoutView,
    CreateOrderView,
    PlanListView,
    TransactionListView,
    VerifyPaymentView,
)
from .webhooks import payment_webhook

urlpatterns = [
    path("balance", BalanceView.as_view(), name="billing-balance"),
    path("transactions", TransactionListView.as_view(), name="billing-transactions"),
    path("plan", ChangePlanView.as_view(), name="billing-change-plan"),
    path("checkout", CheckoutView.as_view(), name="billing-checkout"),
    path("create-order", CreateOrderView.as_view(), name="billing-create-order"),
    path("verify-payment", VerifyPaymentView.as_view(), name="billing-verify-payment"),
    path("plans", PlanListView.as_view(), name="billing-plans"),
    path("webhook", payment_webhook, name="billing-webhook"),
    path("webhook/razorpay", payment_webhook, name="billing-razorpay-webhook"),
]
