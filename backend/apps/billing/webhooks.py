"""
Inbound webhook handler for the payment gateway (Stripe/Razorpay-style).
Verifies the signature, then updates plan/credits accordingly.
"""
import hashlib
import hmac
import logging

from django.conf import settings
from django.http import HttpResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny

logger = logging.getLogger(__name__)


def _verify_signature(payload: bytes, signature: str) -> bool:
    if not settings.BILLING_WEBHOOK_SECRET:
        return True  # local dev without a configured secret
    expected = hmac.new(settings.BILLING_WEBHOOK_SECRET.encode(), payload, hashlib.sha256).hexdigest()
    return hmac.compare_digest(expected, signature or "")


@csrf_exempt
@api_view(["POST"])
@permission_classes([AllowAny])
def payment_webhook(request):
    signature = request.headers.get("X-Webhook-Signature", "")
    if not _verify_signature(request.body, signature):
        return HttpResponseBadRequest("Invalid signature")

    event = request.data
    event_type = event.get("type")
    logger.info("Received billing webhook: %s", event_type)

    # TODO: handle invoice.paid / subscription.updated / payment.failed, etc.

    return HttpResponse(status=200)
