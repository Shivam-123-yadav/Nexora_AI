"""Central settings, loaded from environment variables (.env)."""
from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    # Core
    ENV: str = "development"
    DEBUG: bool = True
    APP_NAME: str = "Nexora AI Engine"
    API_V1_PREFIX: str = "/api/v1"

    # Internal auth shared with the Django backend
    INTERNAL_API_KEY: str = "change-this-internal-key"

    # CORS
    ALLOWED_ORIGINS: str = "http://localhost:5173,http://localhost:8000"

    # Redis
    REDIS_URL: str = "redis://localhost:6379/1"

    # LLM providers
    OPENAI_API_KEY: str = ""
    ANTHROPIC_API_KEY: str = ""
    ANTHROPIC_WORKSPACE_ID: str = ""
    GEMINI_API_KEY: str = ""
    XAI_API_KEY: str = ""
    MISTRAL_API_KEY: str = ""
    DEEPSEEK_API_KEY: str = ""
    QWEN_API_KEY: str = ""
    COHERE_API_KEY: str = ""
    GROQ_API_KEY: str = ""
    TOGETHER_API_KEY: str = ""
    FIREWORKS_API_KEY: str = ""
    OPENROUTER_API_KEY: str = ""

    # Image providers
    STABILITY_API_KEY: str = ""
    REPLICATE_API_KEY: str = ""
    FAL_API_KEY: str = ""
    LEONARDO_API_KEY: str = ""
    BFL_API_KEY: str = ""

    # Audio providers
    ELEVENLABS_API_KEY: str = ""
    DEEPGRAM_API_KEY: str = ""
    ASSEMBLYAI_API_KEY: str = ""
    MURF_API_KEY: str = ""

    # Video providers
    RUNWAY_API_KEY: str = ""
    LUMA_API_KEY: str = ""
    KLING_API_KEY: str = ""

    # Search providers
    TAVILY_API_KEY: str = ""
    EXA_API_KEY: str = ""
    BRAVE_API_KEY: str = ""
    SERPAPI_API_KEY: str = ""

    # Embeddings providers
    VOYAGE_API_KEY: str = ""
    JINA_API_KEY: str = ""

    # Default routing
    DEFAULT_LLM_PROVIDER: str = "gemini"
    DEFAULT_LLM_MODEL: str = "gemini-2.0-flash"
    DEFAULT_IMAGE_PROVIDER: str = "openai"
    DEFAULT_AUDIO_PROVIDER: str = "elevenlabs"
    DEFAULT_VIDEO_PROVIDER: str = "replicate"
    DEFAULT_SEARCH_PROVIDER: str = "tavily"
    DEFAULT_EMBEDDINGS_PROVIDER: str = "openai"

    @property
    def allowed_origins_list(self) -> list[str]:
        return [o.strip() for o in self.ALLOWED_ORIGINS.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
