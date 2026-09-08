import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.llm import BaseLLMProvider, LLMMessage, LLMResult

API_URL = "https://openrouter.ai/api/v1/chat/completions"


class OpenRouterProvider(BaseLLMProvider):
    """Aggregator giving access to many models through one OpenAI-compatible API."""

    name = "openrouter"

    async def chat(self, messages: list[LLMMessage], model: str = "openai/gpt-4o-mini", **kwargs) -> LLMResult:
        settings = get_settings()
        if not settings.OPENROUTER_API_KEY:
            raise ProviderNotConfiguredError("OPENROUTER_API_KEY is not set.")

        payload = {
            "model": model,
            "messages": [{"role": m.role, "content": m.content} for m in messages],
            "max_tokens": kwargs.get("max_tokens", 8192),
        }
        headers = {
            "Authorization": f"Bearer {settings.OPENROUTER_API_KEY}",
            "HTTP-Referer": "https://nexora.ai",
            "X-Title": "Nexora AI",
        }

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"OpenRouter request failed: {exc}") from exc

        data = resp.json()
        text = data["choices"][0]["message"]["content"]
        tokens = data.get("usage", {}).get("total_tokens", 0)
        return LLMResult(text=text, model=model, provider=self.name, tokens_used=tokens, raw=data)
