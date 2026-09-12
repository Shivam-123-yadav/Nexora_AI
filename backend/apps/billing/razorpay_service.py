"""Small provider adapter for Razorpay's order and verification APIs."""

import razorpay
from django.conf import settings


class RazorpayNotConfiguredError(RuntimeError):
    pass


class RazorpayService:
    def __init__(self):
        if not settings.RAZORPAY_KEY_ID or not settings.RAZORPAY_KEY_SECRET:
            raise RazorpayNotConfiguredError("Razorpay is not configured.")
        self.client = razorpay.Client(auth=(settings.RAZORPAY_KEY_ID, settings.RAZORPAY_KEY_SECRET))

    def create_order(self, *, amount_paise: int, receipt: str, notes: dict[str, str] | None = None):
        return self.client.order.create(
            {
                "amount": amount_paise,
                "currency": "INR",
                "receipt": receipt,
                "notes": notes or {},
                "payment_capture": 1,
            }
        )

    def verify_payment_signature(self, *, order_id: str, payment_id: str, signature: str) -> None:
        self.client.utility.verify_payment_signature(
            {
                "razorpay_order_id": order_id,
                "razorpay_payment_id": payment_id,
                "razorpay_signature": signature,
            }
        )

    def fetch_payment(self, payment_id: str):
        return self.client.payment.fetch(payment_id)

    def fetch_order(self, order_id: str):
        return self.client.order.fetch(order_id)
    
    def fetch_order_payments(self, order_id: str):
        return self.client.order.payments(order_id)

    def verify_webhook_signature(self, *, payload: str, signature: str) -> None:
        self.client.utility.verify_webhook_signature(payload, signature, settings.RAZORPAY_WEBHOOK_SECRET)
