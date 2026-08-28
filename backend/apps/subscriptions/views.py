from rest_framework.exceptions import NotFound
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Subscription
from .serializers import SubscriptionSerializer


class CurrentSubscriptionView(APIView):
    """GET /api/subscriptions/current"""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        try:
            subscription = request.user.subscription
        except Subscription.DoesNotExist:
            raise NotFound("No active subscription.")
        return Response(SubscriptionSerializer(subscription).data)
