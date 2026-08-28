"""
Rough relative cost tiers per LLM provider/model, used to pick the
cheapest adequate option when the caller doesn't pin a specific model
(e.g. simple chat turns vs. a Council-worthy hard problem).
"""

# Lower number = cheaper. Purely relative, for routing decisions only —
# NOT used for real billing (see backend apps.billing for that).
COST_TIER = {
    "groq": 1,
    "deepseek": 1,
    "together": 1,
    "fireworks": 1,
    "qwen": 1,
    "openai": 2,
    "mistral": 2,
    "gemini": 2,
    "cohere": 2,
    "xai": 3,
    "openrouter": 2,
    "anthropic": 3,
}


def cheapest_provider(candidates: list[str]) -> str:
    if not candidates:
        raise ValueError("candidates must not be empty")
    return min(candidates, key=lambda p: COST_TIER.get(p, 99))


def sort_by_cost(candidates: list[str]) -> list[str]:
    return sorted(candidates, key=lambda p: COST_TIER.get(p, 99))
