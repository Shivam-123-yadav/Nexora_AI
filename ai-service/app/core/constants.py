"""Shared enums/constants used across the ai-service."""

LLM_PROVIDERS = [
    "openai", "anthropic", "gemini", "xai", "mistral", "deepseek",
    "qwen", "cohere", "groq", "together", "fireworks", "openrouter",
]

IMAGE_PROVIDERS = ["openai", "google", "flux", "stability", "replicate", "fal", "leonardo"]
AUDIO_PROVIDERS = ["openai", "elevenlabs", "deepgram", "assemblyai", "murf", "google"]
VIDEO_PROVIDERS = ["veo", "runway", "luma", "kling", "replicate", "fal"]
SEARCH_PROVIDERS = ["tavily", "exa", "brave", "serpapi"]
EMBEDDINGS_PROVIDERS = ["openai", "cohere", "voyage", "jina", "google"]

AGENT_IDS = ["research", "coding", "document", "writing", "creative", "data", "planning", "critic"]

TASK_TYPES = [
    "chat", "generate", "image", "audio", "video",
    "research", "coding", "documents", "agents", "workflows",
]
