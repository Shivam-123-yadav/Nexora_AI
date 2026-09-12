from django.db.models import Case, IntegerField, When
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from common.constants import PLAN_FREE

from .models import BillingTransaction, PaymentOrder, Plan
from .serializers import (
    BalanceSerializer,
    ChangePlanSerializer,
    CreateOrderSerializer,
    PlanSerializer,
    TransactionSerializer,
    VerifyPaymentSerializer,
)
from .services import (
    change_plan,
    create_razorpay_order,
    get_plan_upgrade_response,
    verify_and_settle_razorpay_payment,
)
from apps.credits.services import CreditService


class BalanceView(APIView):
    """GET /api/billing/balance -> {credits, limit}"""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        data = CreditService.get_balance(request.user)
        return Response(BalanceSerializer(data).data)


class TransactionListView(ListAPIView):
    """GET /api/billing/transactions"""

    serializer_class = TransactionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return BillingTransaction.objects.filter(user=self.request.user).exclude(
            reference__isnull=True,
            description__startswith="Switched to ",
        )


class ChangePlanView(APIView):
    """POST /api/billing/plan {planId}"""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.is_superuser:
            return Response({"message": "Admin accounts do not require payment.", "unlimited": True})
        serializer = ChangePlanSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        plan_id = serializer.validated_data["planId"]
        if plan_id != PLAN_FREE and plan_id != request.user.plan:
            return Response(
                {
                    "error": {
                        "code": "payment_required",
                        "message": "Paid plan upgrades require a verified payment before activation.",
                    }
                },
                status=402,
            )

        change_plan(request.user, plan_id)
        return Response(status=204)


class CheckoutView(APIView):
    """POST /api/billing/checkout {planId}"""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.is_superuser:
            return Response({"message": "Admin accounts do not require payment.", "unlimited": True})
        serializer = ChangePlanSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        plan = Plan.objects.get(id=serializer.validated_data["planId"])
        response = get_plan_upgrade_response(request.user, plan)

        if response["paymentRequired"]:
            order = PaymentOrder.objects.create(
                user=request.user,
                plan=plan,
                amount_display=plan.price_display,
                provider=response["provider"] or "razorpay",
            )
            return Response(
                {
                    "error": {
                        "code": "payment_required",
                        "message": response["message"],
                    },
                    "status": response["status"],
                    "paymentRequired": True,
                    "provider": response["provider"],
                    "planId": response["planId"],
                    "planName": response["planName"],
                    "message": response["message"],
                    "orderId": str(order.id),
                },
                status=402,
            )

        change_plan(request.user, plan.id)
        response["status"] = "activated"
        return Response(response)


class CreateOrderView(APIView):
    """POST /api/billing/create-order {plan_id}"""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.is_superuser:
            return Response({"message": "Admin accounts do not require payment.", "unlimited": True})
        serializer = CreateOrderSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        plan = Plan.objects.get(id=serializer.validated_data["plan_id"])
        _, response = create_razorpay_order(request.user, plan)
        return Response(response)


class VerifyPaymentView(APIView):
    """POST /api/billing/verify-payment with Razorpay checkout response fields."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        if request.user.is_superuser:
            return Response({"message": "Admin accounts do not require payment.", "unlimited": True})
        serializer = VerifyPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        payment_order = verify_and_settle_razorpay_payment(
            request.user,
            order_id=serializer.validated_data["razorpay_order_id"],
            payment_id=serializer.validated_data["razorpay_payment_id"],
            signature=serializer.validated_data["razorpay_signature"],
            plan_id=serializer.validated_data["plan_id"],
        )
        return Response(
            {
                "status": "activated",
                "plan_id": payment_order.plan_id,
                "payment_id": payment_order.razorpay_payment_id,
                "order_id": payment_order.provider_order_id,
            }
        )


class PlanListView(ListAPIView):
    """GET /api/billing/plans"""

    serializer_class = PlanSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return Plan.objects.order_by(
            Case(
                When(id="free", then=1),
                When(id="pro", then=2),
                When(id="power", then=3),
                default=99,
                output_field=IntegerField(),
            )
        )
