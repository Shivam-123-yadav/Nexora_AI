"""Compatibility wrappers for the central credit service."""

from .models import User
from apps.billing.models import Plan
from apps.credits.services import CreditService


def has_sufficient_credits(user: User, amount: int) -> bool:
    return CreditService.has_enough_credits(user, amount)


def deduct_credits(user: User, amount: int) -> User:
    CreditService.deduct_credits(user, amount, "Credit deduction")
    user.refresh_from_db()
    return user


def add_credits(user: User, amount: int) -> User:
    CreditService.add_credits(user, amount, "Credit addition")
    user.refresh_from_db()
    return user


def apply_plan(user: User, plan: str, credit_limit: int) -> User:
    selected_plan = Plan.objects.get(id=plan)
    CreditService.activate_plan(user, selected_plan, reference=f"compat-plan-change:{user.pk}:{plan}")
    user.refresh_from_db()
    return user
