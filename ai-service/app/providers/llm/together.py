import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.llm import BaseLLMProvider, LLMMessage, LLMResult

API_URL = "https://api.together.xyz/v1/chat/completions"


class TogetherProvider(BaseLLMProvider):
    name = "together"

    async def chat(self, messages: list[LLMMessage], model: str = "meta-llama/Llama-3.3-70B-Instruct-Turbo", **kwargs) -> LLMResult:
        settings = get_settings()
        if not settings.TOGETHER_API_KEY:
            raise ProviderNotConfiguredError("TOGETHER_API_KEY is not set.")

        payload = {
            "model": model,
            "messages": [{"role": m.role, "content": m.content} for m in messages],
            "max_tokens": kwargs.get("max_tokens", 8192),
        }
        headers = {"Authorization": f"Bearer {settings.TOGETHER_API_KEY}"}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Together request failed: {exc}") from exc

        data = resp.json()
        text = data["choices"][0]["message"]["content"]
        tokens = data.get("usage", {}).get("total_tokens", 0)
        return LLMResult(text=text, model=model, provider=self.name, tokens_used=tokens, raw=data)
