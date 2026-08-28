from django.db import transaction

from apps.audit.services import log_action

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
        description=f"Switched to {plan.name} plan",
        credits=delta,
    )
    log_action(user=user, action="billing.change_plan", metadata={"plan": plan.id})
    return plan


def record_transaction(user, description: str, credits_delta: int) -> BillingTransaction:
    return BillingTransaction.objects.create(user=user, description=description, credits=credits_delta)
