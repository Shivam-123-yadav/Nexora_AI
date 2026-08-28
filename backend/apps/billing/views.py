from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import BillingTransaction, Plan
from .serializers import BalanceSerializer, ChangePlanSerializer, PlanSerializer, TransactionSerializer
from .services import change_plan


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
        change_plan(request.user, serializer.validated_data["planId"])
        return Response(status=204)


class PlanListView(ListAPIView):
    """GET /api/billing/plans"""

    queryset = Plan.objects.all()
    serializer_class = PlanSerializer
    permission_classes = [IsAuthenticated]
