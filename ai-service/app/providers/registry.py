"""
Central registry mapping a provider name -> provider instance, per category.
router/provider_router.py and router/model_router.py consult this instead
of importing concrete provider classes directly, so adding a new provider
is a one-line change here.
"""
from app.providers.audio.assemblyai import AssemblyAIProvider
from app.providers.audio.deepgram import DeepgramProvider
from app.providers.audio.elevenlabs import ElevenLabsProvider
from app.providers.audio.google import GoogleAudioProvider
from app.providers.audio.murf import MurfProvider
from app.providers.audio.openai import OpenAIAudioProvider
from app.providers.image.fal import FalProvider
from app.providers.image.flux import FluxProvider
from app.providers.image.google import GoogleImageProvider
from app.providers.image.leonardo import LeonardoProvider
from app.providers.image.openai import OpenAIImageProvider
from app.providers.image.replicate import ReplicateImageProvider
from app.providers.image.stability import StabilityProvider
from app.providers.llm.anthropic import AnthropicProvider
from app.providers.llm.cohere import CohereProvider
from app.providers.llm.deepseek import DeepSeekProvider
from app.providers.llm.fireworks import FireworksProvider
from app.providers.llm.gemini import GeminiProvider
from app.providers.llm.groq import GroqProvider
from app.providers.llm.mistral import MistralProvider
from app.providers.llm.openai import OpenAIProvider
from app.providers.llm.openrouter import OpenRouterProvider
from app.providers.llm.qwen import QwenProvider
from app.providers.llm.together import TogetherProvider
from app.providers.llm.xai import XAIProvider
from app.providers.video.fal import FalVideoProvider
from app.providers.video.kling import KlingProvider
from app.providers.video.luma import LumaProvider
from app.providers.video.replicate import ReplicateVideoProvider
from app.providers.video.runway import RunwayProvider
from app.providers.video.veo import VeoProvider

LLM_REGISTRY = {
    "openai": OpenAIProvider(),
    "anthropic": AnthropicProvider(),
    "gemini": GeminiProvider(),
    "xai": XAIProvider(),
    "mistral": MistralProvider(),
    "deepseek": DeepSeekProvider(),
    "qwen": QwenProvider(),
    "cohere": CohereProvider(),
    "groq": GroqProvider(),
    "together": TogetherProvider(),
    "fireworks": FireworksProvider(),
    "openrouter": OpenRouterProvider(),
}

IMAGE_REGISTRY = {
    "openai": OpenAIImageProvider(),
    "google": GoogleImageProvider(),
    "flux": FluxProvider(),
    "stability": StabilityProvider(),
    "replicate": ReplicateImageProvider(),
    "fal": FalProvider(),
    "leonardo": LeonardoProvider(),
}

AUDIO_REGISTRY = {
    "openai": OpenAIAudioProvider(),
    "elevenlabs": ElevenLabsProvider(),
    "deepgram": DeepgramProvider(),
    "assemblyai": AssemblyAIProvider(),
    "murf": MurfProvider(),
    "google": GoogleAudioProvider(),
}

VIDEO_REGISTRY = {
    "veo": VeoProvider(),
    "runway": RunwayProvider(),
    "luma": LumaProvider(),
    "kling": KlingProvider(),
    "replicate": ReplicateVideoProvider(),
    "fal": FalVideoProvider(),
}


def get_llm_provider(name: str):
    from app.core.exceptions import ProviderNotConfiguredError

    provider = LLM_REGISTRY.get(name)
    if not provider:
        raise ProviderNotConfiguredError(f"Unknown LLM provider '{name}'.")
    return provider


def get_image_provider(name: str):
    from app.core.exceptions import ProviderNotConfiguredError

    provider = IMAGE_REGISTRY.get(name)
    if not provider:
        raise ProviderNotConfiguredError(f"Unknown image provider '{name}'.")
    return provider


def get_audio_provider(name: str):
    from app.core.exceptions import ProviderNotConfiguredError

    provider = AUDIO_REGISTRY.get(name)
    if not provider:
        raise ProviderNotConfiguredError(f"Unknown audio provider '{name}'.")
    return provider


def get_video_provider(name: str):
    from app.core.exceptions import ProviderNotConfiguredError

    provider = VIDEO_REGISTRY.get(name)
    if not provider:
        raise ProviderNotConfiguredError(f"Unknown video provider '{name}'.")
    return provider


def get_search_provider(name: str):
    from app.core.exceptions import ProviderNotConfiguredError
    from app.search.brave import BraveSearchProvider
    from app.search.exa import ExaSearchProvider
    from app.search.serpapi import SerpAPISearchProvider
    from app.search.tavily import TavilySearchProvider

    registry = {
        "tavily": TavilySearchProvider(),
        "exa": ExaSearchProvider(),
        "brave": BraveSearchProvider(),
        "serpapi": SerpAPISearchProvider(),
    }
    provider = registry.get(name)
    if not provider:
        raise ProviderNotConfiguredError(f"Unknown search provider '{name}'.")
    return provider


def get_embeddings_provider(name: str):
    from app.core.exceptions import ProviderNotConfiguredError
    from app.embeddings.cohere import CohereEmbeddingsProvider
    from app.embeddings.google import GoogleEmbeddingsProvider
    from app.embeddings.jina import JinaEmbeddingsProvider
    from app.embeddings.openai import OpenAIEmbeddingsProvider
    from app.embeddings.voyage import VoyageEmbeddingsProvider

    registry = {
        "openai": OpenAIEmbeddingsProvider(),
        "cohere": CohereEmbeddingsProvider(),
        "voyage": VoyageEmbeddingsProvider(),
        "jina": JinaEmbeddingsProvider(),
        "google": GoogleEmbeddingsProvider(),
    }
    provider = registry.get(name)
    if not provider:
        raise ProviderNotConfiguredError(f"Unknown embeddings provider '{name}'.")
    return provider
