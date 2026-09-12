from django.db import transaction

from apps.audit.services import log_action
from common.constants import PLAN_FREE
from common.exceptions import ServiceError

from .models import BillingTransaction, Plan


@transaction.atomic
def change_plan(user, plan_id: str) -> Plan:
    plan = Plan.objects.get(id=plan_id)
    delta = plan.credit_allowance - user.credit_limit

    user.plan = plan.id
    user.credit_limit = plan.credit_allowance
    user.credits = plan.credit_allowance
    user.save(update_fields=["plan", "credit_limit", "credits"])

    BillingTransaction.objects.create(
        user=user,
        description=f"Activated {plan.name} plan",
        credits=delta,
    )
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
    return BillingTransaction.objects.create(user=user, description=description, credits=credits_delta)
