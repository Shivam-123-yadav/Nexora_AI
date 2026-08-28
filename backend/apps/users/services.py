"""Business logic for user accounts: credits management, plan changes."""
from common.exceptions import InsufficientCreditsError

from .models import User


def has_sufficient_credits(user: User, amount: int) -> bool:
    return user.credits >= amount


def deduct_credits(user: User, amount: int) -> User:
    if not has_sufficient_credits(user, amount):
        raise InsufficientCreditsError()
    user.credits = user.credits - amount
    user.save(update_fields=["credits"])
    return user


def add_credits(user: User, amount: int) -> User:
    user.credits += amount
    user.save(update_fields=["credits"])
    return user


def apply_plan(user: User, plan: str, credit_limit: int) -> User:
    user.plan = plan
    user.credit_limit = credit_limit
    user.credits = credit_limit
    user.save(update_fields=["plan", "credit_limit", "credits"])
    return user
