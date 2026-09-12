from django.conf import settings


PROVIDER_KEYS = {
    "openai": "OPENAI_API_KEY",
    "anthropic": "ANTHROPIC_API_KEY",
    "gemini": "GEMINI_API_KEY",
    "xai": "XAI_API_KEY",
    "mistral": "MISTRAL_API_KEY",
    "deepseek": "DEEPSEEK_API_KEY",
    "qwen": "QWEN_API_KEY",
    "cohere": "COHERE_API_KEY",
    "groq": "GROQ_API_KEY",
    "together": "TOGETHER_API_KEY",
    "fireworks": "FIREWORKS_API_KEY",
    "openrouter": "OPENROUTER_API_KEY",
    "replicate": "REPLICATE_API_KEY",
    "fal": "FAL_API_KEY",
    "stability": "STABILITY_API_KEY",
    "runway": "RUNWAY_API_KEY",
    "luma": "LUMA_API_KEY",
    "kling": "KLING_API_KEY",
    "tavily": "TAVILY_API_KEY",
    "exa": "EXA_API_KEY",
    "brave": "BRAVE_API_KEY",
    "serpapi": "SERPAPI_API_KEY",
    "elevenlabs": "ELEVENLABS_API_KEY",
    "deepgram": "DEEPGRAM_API_KEY",
}

CATEGORIES = {
    "openai": "llm/image/audio/embeddings", "anthropic": "llm", "gemini": "llm/image/audio/embeddings",
    "groq": "llm", "openrouter": "llm", "replicate": "image/video", "runway": "video",
    "tavily": "search", "exa": "search", "brave": "search", "serpapi": "search",
}

ROUTING = {
    "chat": {"primary": "gemini", "fallback": "openai"},
    "research": {"primary": "tavily", "fallback": "exa"},
    "image": {"primary": "openai", "fallback": "replicate"},
    "video": {"primary": "replicate", "fallback": "runway"},
}


def provider_rows(usage_queryset):
    rows = []
    for provider, setting_name in PROVIDER_KEYS.items():
        usage = usage_queryset.filter(provider=provider)
        requests = usage.count()
        failures = usage.filter(status="failed").count()
        rows.append({
            "provider": provider,
            "category": CATEGORIES.get(provider, "other"),
            "configured": bool(getattr(settings, setting_name, "")),
            "enabled": bool(getattr(settings, setting_name, "")),
            "primary": provider in {item["primary"] for item in ROUTING.values()},
            "fallback": provider in {item["fallback"] for item in ROUTING.values()},
            "last_success": usage.filter(status="succeeded").values_list("created_at", flat=True).first(),
            "last_failure": usage.filter(status="failed").values_list("created_at", flat=True).first(),
            "request_count": requests,
            "success_count": usage.filter(status="succeeded").count(),
            "failure_count": failures,
            "estimated_cost": sum((row.estimated_provider_cost or 0 for row in usage), 0),
            "status": "not_configured" if not getattr(settings, setting_name, "") else "degraded" if failures else "healthy",
        })
    return rows
