from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from common.constants import PLAN_FREE

from .models import BillingTransaction, Plan
from .serializers import BalanceSerializer, ChangePlanSerializer, PlanSerializer, TransactionSerializer
from .services import change_plan, get_plan_upgrade_response


class BalanceView(APIView):
    """GET /api/billing/balance -> {credits, limit}"""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        data = {"credits": request.user.credits, "limit": request.user.credit_limit}
        return Response(BalanceSerializer(data).data)


class TransactionListView(ListAPIView):
    """GET /api/billing/transactions"""

    serializer_class = TransactionSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        return BillingTransaction.objects.filter(user=self.request.user)


class ChangePlanView(APIView):
    """POST /api/billing/plan {planId}"""

    permission_classes = [IsAuthenticated]

    def post(self, request):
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
        serializer = ChangePlanSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        plan = Plan.objects.get(id=serializer.validated_data["planId"])
        response = get_plan_upgrade_response(request.user, plan)

        if response["paymentRequired"]:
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
                },
                status=402,
            )

        change_plan(request.user, plan.id)
        response["status"] = "activated"
        return Response(response)


class PlanListView(ListAPIView):
    """GET /api/billing/plans"""

    queryset = Plan.objects.all()
    serializer_class = PlanSerializer
    permission_classes = [IsAuthenticated]
