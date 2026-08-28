"""
Higher-level routing: given a task's *complexity*, not just its category,
decide which provider+model combo to use. Simple chat turns go to a cheap
fast model; complex/critical tasks escalate to a stronger model (and can
be handed to app.council for multi-model consensus).
"""
from app.core.config import get_settings
from app.router.cost_optimizer import sort_by_cost
from app.router.fallback import LLM_FALLBACK_CHAIN

COMPLEX_MODEL_BY_PROVIDER = {
    "openai": "gpt-4o",
    "anthropic": "claude-opus-5",
    "gemini": "gemini-2.0-pro",
    "xai": "grok-3",
    "mistral": "mistral-large-latest",
    "deepseek": "deepseek-reasoner",
    "qwen": "qwen-max",
    "cohere": "command-r-plus",
    "groq": "openai/gpt-oss-20b",
    "together": "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    "fireworks": "accounts/fireworks/models/llama-v3p3-70b-instruct",
    "openrouter": "openai/gpt-4o",
}

FAST_MODEL_BY_PROVIDER = {
    "openai": "gpt-4o-mini",
    "anthropic": "claude-haiku-4-5",
    "gemini": "gemini-2.0-flash",
    "groq": "openai/gpt-oss-20b",
    "deepseek": "deepseek-chat",
    "xai": "grok-3",
    "mistral": "mistral-small-latest",
    "qwen": "qwen-turbo",
    "cohere": "command-r",
    "together": "meta-llama/Llama-3.3-70B-Instruct-Turbo",
    "fireworks": "accounts/fireworks/models/llama-v3p1-8b-instruct",
    "openrouter": "openai/gpt-4o-mini",
}


def select_model(task_complexity: str = "simple", preferred_provider: str | None = None) -> tuple[str, str]:
    """Returns (provider, model) for a given complexity: 'simple' | 'complex'."""
    settings = get_settings()

    if task_complexity == "complex":
        provider = preferred_provider or "anthropic"
        model = COMPLEX_MODEL_BY_PROVIDER.get(provider, settings.DEFAULT_LLM_MODEL)
        return provider, model

    cheap_first = sort_by_cost(LLM_FALLBACK_CHAIN)
    provider = preferred_provider or cheap_first[0]
    model = FAST_MODEL_BY_PROVIDER.get(provider, settings.DEFAULT_LLM_MODEL)
    return provider, model
