"""
Ordered fallback chains: if the primary provider for a task fails or is
unhealthy, try the next one. Keeps a single agent/chat request resilient
to any one provider having an outage.
"""
from app.core.constants import LLM_PROVIDERS

LLM_FALLBACK_CHAIN: list[str] = [
    "openai", "anthropic", "gemini", "xai", "mistral", "deepseek",
    "qwen", "cohere", "groq", "together", "fireworks", "openrouter",
]
IMAGE_FALLBACK_CHAIN: list[str] = ["openai", "google", "stability", "flux", "replicate", "fal", "leonardo"]
AUDIO_FALLBACK_CHAIN: list[str] = ["openai", "elevenlabs", "deepgram", "assemblyai", "murf", "google"]
VIDEO_FALLBACK_CHAIN: list[str] = ["veo", "runway", "luma", "kling", "replicate", "fal"]
SEARCH_FALLBACK_CHAIN: list[str] = ["tavily", "exa", "brave", "serpapi"]

assert all(p in LLM_PROVIDERS for p in LLM_FALLBACK_CHAIN)


def chain_for(category: str) -> list[str]:
    return {
        "llm": LLM_FALLBACK_CHAIN,
        "image": IMAGE_FALLBACK_CHAIN,
        "audio": AUDIO_FALLBACK_CHAIN,
        "video": VIDEO_FALLBACK_CHAIN,
        "search": SEARCH_FALLBACK_CHAIN,
    }.get(category, [])
