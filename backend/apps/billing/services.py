from django.conf import settings
from django.db import transaction

from apps.audit.services import log_action
from common.constants import PLAN_FREE
from common.exceptions import PaymentProviderError, PaymentVerificationError, ServiceError

from .models import BillingTransaction, PaymentOrder, Plan
from .razorpay_service import RazorpayNotConfiguredError, RazorpayService
from apps.credits.services import CreditService


@transaction.atomic
def change_plan(user, plan_id: str) -> Plan:
    plan = Plan.objects.get(id=plan_id)
    if user.is_superuser:
        return plan
    if plan.id == user.plan:
        return plan
    if plan.id != PLAN_FREE and plan.id != user.plan:
        raise ServiceError(
            detail="Paid plan upgrades require a verified payment before activation.",
            code="payment_required",
        )
    CreditService.activate_plan(user, plan, reference=f"manual-plan-change:{user.pk}:{plan.id}")
    log_action(user=user, action="billing.change_plan", metadata={"plan": plan.id})
    return plan


def get_plan_upgrade_response(user, plan: Plan):
    if user.is_superuser:
        return {
            "status": "admin_unlimited",
            "paymentRequired": False,
            "provider": None,
            "planId": plan.id,
            "planName": "Admin",
            "message": "Admin accounts do not require payment.",
            "unlimited": True,
        }
    if plan.id == PLAN_FREE or user.plan == plan.id:
        return {
            "status": "activated",
            "paymentRequired": False,
            "provider": None,
            "planId": plan.id,
            "planName": plan.name,
            "message": f"{plan.name} plan is active.",
        }

    return {
        "status": "payment_required",
        "paymentRequired": True,
        "provider": "razorpay",
        "planId": plan.id,
        "planName": plan.name,
        "message": f"Upgrade to {plan.name} requires a verified payment before activating the plan.",
    }


def record_transaction(user, description: str, credits_delta: int) -> BillingTransaction:
    transaction_type = "credit" if credits_delta >= 0 else "debit"
    return CreditService.create_transaction(user, credits_delta, description, transaction_type)


def create_razorpay_order(user, plan: Plan) -> tuple[PaymentOrder, dict]:
    if plan.id == PLAN_FREE or plan.amount_paise <= 0:
        raise ServiceError(detail="Free plan does not require payment.", code="invalid_plan")

    existing = PaymentOrder.objects.filter(
        user=user,
        plan=plan,
        status="pending",
        provider_order_id__gt="",
    ).first()
    if existing:
        return existing, {
            "order_id": existing.provider_order_id,
            "amount": existing.amount_paise,
            "currency": existing.currency,
            "razorpay_key_id": settings.RAZORPAY_KEY_ID,
            "plan_id": plan.id,
        }

    local_order = PaymentOrder.objects.create(
        user=user,
        plan=plan,
        amount_display=plan.price_display,
        amount_paise=plan.amount_paise,
        currency="INR",
    )
    try:
        provider = RazorpayService()
        order = provider.create_order(
            amount_paise=plan.amount_paise,
            receipt=f"nexora-{local_order.id}",
            notes={"user_id": str(user.id), "plan_id": plan.id},
        )
    except RazorpayNotConfiguredError as exc:
        local_order.status = "failed"
        local_order.save(update_fields=["status", "updated_at"])
        raise PaymentProviderError() from exc
    except Exception as exc:
        local_order.status = "failed"
        local_order.save(update_fields=["status", "updated_at"])
        raise PaymentProviderError() from exc

    provider_order_id = str(order.get("id", ""))
    if not provider_order_id or int(order.get("amount", 0)) != plan.amount_paise:
        local_order.status = "failed"
        local_order.save(update_fields=["status", "updated_at"])
        raise PaymentProviderError(detail="Payment provider returned an invalid order.")

    local_order.provider_order_id = provider_order_id
    local_order.save(update_fields=["provider_order_id", "updated_at"])
    return local_order, {
        "order_id": provider_order_id,
        "amount": plan.amount_paise,
        "currency": "INR",
        "razorpay_key_id": settings.RAZORPAY_KEY_ID,
        "plan_id": plan.id,
    }


@transaction.atomic
def settle_razorpay_payment(
    payment_order: PaymentOrder,
    *,
    payment_id: str,
    signature: str = "",
) -> PaymentOrder:
    locked_order = PaymentOrder.objects.select_for_update().select_related("plan", "user").get(pk=payment_order.pk)
    if locked_order.status == "paid":
        return locked_order

    plan = locked_order.plan
    reference = f"razorpay:payment:{payment_id}"
    CreditService.activate_plan(
        locked_order.user,
        plan,
        reference=reference,
        provider="razorpay",
        payment_id=payment_id,
        order_id=locked_order.provider_order_id,
        amount_paise=locked_order.amount_paise,
        currency=locked_order.currency,
    )
    locked_order.status = "paid"
    locked_order.razorpay_payment_id = payment_id
    locked_order.razorpay_signature = signature
    locked_order.save(update_fields=["status", "razorpay_payment_id", "razorpay_signature", "updated_at"])
    return locked_order


def verify_and_settle_razorpay_payment(
    user,
    *,
    order_id: str,
    payment_id: str,
    signature: str,
    plan_id: str,
) -> PaymentOrder:
    payment_order = PaymentOrder.objects.filter(
        user=user,
        provider="razorpay",
        provider_order_id=order_id,
        plan_id=plan_id,
    ).select_related("plan").first()
    if payment_order is None:
        raise PaymentVerificationError(detail="Payment order was not found for this account.")
    if payment_order.status == "paid":
        return payment_order

    try:
        provider = RazorpayService()
        provider.verify_payment_signature(order_id=order_id, payment_id=payment_id, signature=signature)
        order = provider.fetch_order(order_id)
        payment = provider.fetch_payment(payment_id)
    except RazorpayNotConfiguredError as exc:
        raise PaymentProviderError() from exc
    except Exception as exc:
        raise PaymentVerificationError(detail="Payment signature or provider verification failed.") from exc

    if (
        int(order.get("amount", 0)) != payment_order.amount_paise
        or order.get("currency") != payment_order.currency
        or payment.get("order_id") != order_id
        or int(payment.get("amount", 0)) != payment_order.amount_paise
        or payment.get("status") not in {"captured", "authorized"}
    ):
        raise PaymentVerificationError(detail="Payment amount, order, or status could not be verified.")
    return settle_razorpay_payment(payment_order, payment_id=payment_id, signature=signature)
