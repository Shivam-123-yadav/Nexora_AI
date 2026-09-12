"""The single write path for user credit balances and credit history."""

from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.billing.models import BillingTransaction
from common.exceptions import InsufficientCreditsError

from .models import CreditLedger


class CreditService:
    @staticmethod
    def is_unlimited(user) -> bool:
        return bool(getattr(user, "is_superuser", False))

    @staticmethod
    def _cost(feature: str) -> int:
        try:
            amount = int(settings.AI_CREDIT_COSTS[feature])
        except (KeyError, TypeError, ValueError):
            raise ValueError(f"No credit cost configured for {feature}")
        if amount <= 0:
            raise ValueError("Credit cost must be positive")
        return amount

    @staticmethod
    def _same_month(first, second) -> bool:
        return first.year == second.year and first.month == second.month

    @classmethod
    @transaction.atomic
    def ensure_current_period(cls, user):
        if cls.is_unlimited(user):
            return user
        locked_user = type(user).objects.select_for_update().get(pk=user.pk)
        now = timezone.now()
        if cls._same_month(locked_user.credit_period_started_at, now):
            return locked_user

        before = locked_user.credits
        locked_user.credits = locked_user.credit_limit
        locked_user.credit_period_started_at = now
        locked_user.save(update_fields=["credits", "credit_period_started_at", "updated_at"])
        delta = locked_user.credits - before
        if delta:
            cls._create_records(
                locked_user,
                delta,
                "Monthly credit allowance reset",
                "bonus",
                reference=f"monthly-reset:{locked_user.pk}:{now:%Y-%m}",
            )
        return locked_user

    @classmethod
    def get_balance(cls, user):
        if cls.is_unlimited(user):
            return {
                "plan": "Admin",
                "credits": None,
                "limit": None,
                "credits_used": None,
                "billing_cycle": "unlimited",
                "period_started_at": None,
                "unlimited": True,
                "billing_required": False,
            }
        user = cls.ensure_current_period(user)
        return {
            "plan": user.plan,
            "credits": user.credits,
            "limit": user.credit_limit,
            "credits_used": cls.credits_used(user),
            "billing_cycle": "monthly",
            "period_started_at": user.credit_period_started_at,
            "unlimited": False,
            "billing_required": True,
        }

    @staticmethod
    def credits_used(user) -> int:
        if CreditService.is_unlimited(user):
            return 0
        period_started_at = getattr(user, "credit_period_started_at", None)
        queryset = BillingTransaction.objects.filter(user=user, transaction_type="debit", status="completed")
        if period_started_at:
            queryset = queryset.filter(created_at__gte=period_started_at)
        return sum(
            abs(row.credits)
            for row in queryset
        )

    @classmethod
    def has_enough_credits(cls, user, amount: int) -> bool:
        if amount <= 0:
            raise ValueError("amount must be positive")
        if cls.is_unlimited(user):
            return True
        user = cls.ensure_current_period(user)
        return user.credits >= amount

    @classmethod
    @transaction.atomic
    def create_transaction(
        cls,
        user,
        amount: int,
        reason: str,
        transaction_type: str,
        *,
        provider: str = "",
        reference: str | None = None,
        status: str = "completed",
    ) -> BillingTransaction:
        if cls.is_unlimited(user):
            return None
        locked_user = type(user).objects.select_for_update().get(pk=user.pk)
        return cls._create_records(
            locked_user,
            amount,
            reason,
            transaction_type,
            provider=provider,
            reference=reference,
            status=status,
        )

    @classmethod
    def _create_records(
        cls,
        user,
        amount: int,
        reason: str,
        transaction_type: str,
        *,
        provider: str = "",
        reference: str | None = None,
        status: str = "completed",
    ) -> BillingTransaction:
        before = user.credits
        after = before + amount
        if after < 0:
            raise InsufficientCreditsError()
        user.credits = after
        user.save(update_fields=["credits", "updated_at"])
        transaction_record = BillingTransaction.objects.create(
            user=user,
            description=reason,
            credits=amount,
            transaction_type=transaction_type,
            balance_before=before,
            balance_after=after,
            status=status,
            provider=provider,
            reference=reference,
        )
        CreditLedger.objects.create(user=user, amount=amount, reason=reason, balance_after=after)
        return transaction_record

    @classmethod
    @transaction.atomic
    def deduct_credits(cls, user, amount: int, reason: str, *, reference: str | None = None, provider: str = ""):
        if amount <= 0:
            raise ValueError("amount must be positive")
        if cls.is_unlimited(user):
            return None
        cls.ensure_current_period(user)
        if reference:
            existing = BillingTransaction.objects.filter(user=user, reference=reference).first()
            if existing:
                return existing
        locked_user = type(user).objects.select_for_update().get(pk=user.pk)
        if locked_user.credits < amount:
            raise InsufficientCreditsError()
        return cls._create_records(
            locked_user,
            -amount,
            reason,
            "debit",
            provider=provider,
            reference=reference,
        )

    @classmethod
    def add_credits(cls, user, amount: int, reason: str, *, reference: str | None = None, provider: str = ""):
        if amount <= 0:
            raise ValueError("amount must be positive")
        if cls.is_unlimited(user):
            return None
        if reference:
            existing = BillingTransaction.objects.filter(user=user, reference=reference).first()
            if existing:
                return existing
        return cls.create_transaction(user, amount, reason, "credit", provider=provider, reference=reference)

    @classmethod
    def refund_credits(cls, user, amount: int, reason: str, *, reference: str | None = None, provider: str = ""):
        if amount <= 0:
            raise ValueError("amount must be positive")
        if cls.is_unlimited(user):
            return None
        if reference:
            existing = BillingTransaction.objects.filter(user=user, reference=reference).first()
            if existing:
                return existing
        return cls.create_transaction(user, amount, reason, "refund", provider=provider, reference=reference)

    @classmethod
    def activate_plan(
        cls,
        user,
        plan,
        *,
        reference: str,
        provider: str = "",
        payment_id: str = "",
        order_id: str = "",
        amount_paise: int = 0,
        currency: str = "INR",
    ):
        if cls.is_unlimited(user):
            return user
        with transaction.atomic():
            locked_user = type(user).objects.select_for_update().get(pk=user.pk)
            if BillingTransaction.objects.filter(user=locked_user, reference=reference).exists():
                return locked_user
            before = locked_user.credits
            locked_user.plan = plan.id
            locked_user.credit_limit = plan.credit_allowance
            locked_user.credits = plan.credit_allowance
            locked_user.credit_period_started_at = timezone.now()
            locked_user.save(update_fields=["plan", "credit_limit", "credits", "credit_period_started_at", "updated_at"])
            BillingTransaction.objects.create(
                user=locked_user,
                description=f"Activated {plan.name} plan",
                credits=plan.credit_allowance - before,
                transaction_type="subscription",
                balance_before=before,
                balance_after=plan.credit_allowance,
                provider=provider,
                plan=plan,
                amount_paise=amount_paise,
                currency=currency,
                payment_id=payment_id,
                order_id=order_id,
                reference=reference,
            )
            CreditLedger.objects.create(
                user=locked_user,
                amount=plan.credit_allowance - before,
                reason=f"Activated {plan.name} plan",
                balance_after=plan.credit_allowance,
            )
            return locked_user

    @classmethod
    def feature_cost(cls, feature: str) -> int:
        return cls._cost(feature)


credit_service = CreditService()


def spend(user, amount: int, reason: str, *, reference: str | None = None):
    return CreditService.deduct_credits(user, amount, reason, reference=reference)


def refill(user, amount: int, reason: str, *, reference: str | None = None):
    return CreditService.add_credits(user, amount, reason, reference=reference)
