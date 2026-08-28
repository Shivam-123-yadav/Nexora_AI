import pytest

from app.router.cost_optimizer import cheapest_provider, sort_by_cost
from app.router.fallback import chain_for
from app.router.health import is_healthy, record_failure, record_success


def test_cheapest_provider_picks_lowest_tier():
    assert cheapest_provider(["anthropic", "groq", "openai"]) == "groq"


def test_sort_by_cost_orders_ascending():
    ordered = sort_by_cost(["anthropic", "groq", "openai"])
    assert ordered[0] == "groq"


def test_health_marks_unhealthy_after_threshold():
    provider = "test-provider"
    assert is_healthy(provider) is True
    for _ in range(3):
        record_failure(provider)
    assert is_healthy(provider) is False
    record_success(provider)
    assert is_healthy(provider) is True


def test_fallback_chain_for_unknown_category_is_empty():
    assert chain_for("unknown") == []
