from django.db import transaction

from common.exceptions import InsufficientCreditsError

from .models import CreditLedger


@transaction.atomic
def spend(user, amount: int, reason: str) -> CreditLedger:
    if amount <= 0:
        raise ValueError("amount must be positive")
    user = type(user).objects.select_for_update().get(pk=user.pk)
    if user.credits < amount:
        raise InsufficientCreditsError()
    user.credits -= amount
    user.save(update_fields=["credits"])
    return CreditLedger.objects.create(user=user, amount=-amount, reason=reason, balance_after=user.credits)


@transaction.atomic
def refill(user, amount: int, reason: str) -> CreditLedger:
    if amount <= 0:
        raise ValueError("amount must be positive")
    user = type(user).objects.select_for_update().get(pk=user.pk)
    user.credits += amount
    user.save(update_fields=["credits"])
    return CreditLedger.objects.create(user=user, amount=amount, reason=reason, balance_after=user.credits)
