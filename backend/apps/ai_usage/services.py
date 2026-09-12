from decimal import Decimal

from .models import AIUsageLog, ProviderPricing


def estimate_provider_cost(*, provider: str, model: str, feature: str, tokens_used: int = 0) -> Decimal | None:
    pricing = list(ProviderPricing.objects.filter(provider=provider, enabled=True).filter(model__in=[model, "*"]))
    if not pricing:
        return None
    price = next((row for row in pricing if row.model == model), pricing[0])
    if price.rate is None:
        return None
    if price.unit == "1k_tokens":
        return price.rate * Decimal(tokens_used) / Decimal(1000)
    if price.unit == "1m_tokens":
        return price.rate * Decimal(tokens_used) / Decimal(1000000)
    if price.unit in {"request", "search_request", "image"}:
        return price.rate
    return None


def record_usage(*, user, feature: str, provider: str, model: str, status: str = "succeeded", tokens_used: int = 0, input_tokens: int = 0, output_tokens: int = 0, cost_credits: int = 0, request_id: str = "", duration_ms: int | None = None) -> AIUsageLog:
    return AIUsageLog.objects.create(
        user=user,
        feature=feature,
        provider=provider,
        model=model,
        status=status,
        tokens_used=tokens_used,
        input_tokens=input_tokens,
        output_tokens=output_tokens,
        cost_credits=cost_credits,
        estimated_provider_cost=estimate_provider_cost(provider=provider, model=model, feature=feature, tokens_used=tokens_used),
        request_id=request_id,
        duration_ms=duration_ms,
    )
