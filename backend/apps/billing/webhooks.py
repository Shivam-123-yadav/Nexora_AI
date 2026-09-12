"""Razorpay webhook verification and idempotent payment event handling."""

import json
import logging

from django.conf import settings
from django.http import HttpResponse, HttpResponseBadRequest
from django.views.decorators.csrf import csrf_exempt
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny

from common.exceptions import PaymentVerificationError

from .models import PaymentOrder
from .razorpay_service import RazorpayNotConfiguredError, RazorpayService
from .services import settle_razorpay_payment

logger = logging.getLogger(__name__)


@csrf_exempt
@api_view(["POST"])
@permission_classes([AllowAny])
def payment_webhook(request):
    signature = request.headers.get("X-Razorpay-Signature", "")
    if not settings.RAZORPAY_WEBHOOK_SECRET:
        return HttpResponseBadRequest("Webhook secret is not configured")

    try:
        provider = RazorpayService()
        provider.verify_webhook_signature(payload=request.body.decode("utf-8"), signature=signature)
        event = json.loads(request.body.decode("utf-8"))
    except Exception as exc:
        logger.warning("Rejected Razorpay webhook: %s", exc)
        return HttpResponseBadRequest("Invalid webhook signature or payload")

    event_type = event.get("event", "")
    payment_entity = event.get("payload", {}).get("payment", {}).get("entity", {})
    order_entity = event.get("payload", {}).get("order", {}).get("entity", {})
    order_id = payment_entity.get("order_id") or order_entity.get("id")
    payment_id = payment_entity.get("id")

    if event_type == "payment.failed":
        if order_id:
            PaymentOrder.objects.filter(provider="razorpay", provider_order_id=order_id, status="pending").update(status="failed")
        return HttpResponse(status=200)

    if event_type not in {"payment.captured", "order.paid"} or not order_id:
        return HttpResponse(status=200)

    try:
        payment_order = PaymentOrder.objects.select_related("plan").get(
            provider="razorpay", provider_order_id=order_id
        )
        if not payment_id:
            payments = provider.fetch_order_payments(order_id).get("items", [])
            captured = next((item for item in payments if item.get("status") in {"captured", "authorized"}), None)
            payment_id = captured.get("id") if captured else None
        if not payment_id:
            raise PaymentVerificationError(detail="No captured payment found for webhook order.")

        remote_order = provider.fetch_order(order_id)
        if int(remote_order.get("amount", 0)) != payment_order.amount_paise:
            raise PaymentVerificationError(detail="Webhook amount does not match the local order.")
        settle_razorpay_payment(payment_order, payment_id=payment_id)
    except (PaymentOrder.DoesNotExist, PaymentVerificationError) as exc:
        logger.warning("Could not settle Razorpay webhook order %s: %s", order_id, exc)
        return HttpResponseBadRequest("Payment could not be settled")
    except Exception:
        logger.exception("Unexpected Razorpay webhook settlement failure for %s", order_id)
        return HttpResponseBadRequest("Payment could not be settled")

    return HttpResponse(status=200)

