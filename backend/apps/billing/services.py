from django.db import transaction

from apps.audit.services import log_action
from common.constants import PLAN_FREE
from common.exceptions import ServiceError

from .models import BillingTransaction, Plan
from apps.credits.services import CreditService


@transaction.atomic
def change_plan(user, plan_id: str) -> Plan:
    plan = Plan.objects.get(id=plan_id)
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
