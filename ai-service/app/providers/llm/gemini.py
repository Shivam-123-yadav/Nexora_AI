import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.llm import BaseLLMProvider, LLMMessage, LLMResult


class GeminiProvider(BaseLLMProvider):
    name = "gemini"

    async def chat(self, messages: list[LLMMessage], model: str = "gemini-2.0-flash", **kwargs) -> LLMResult:
        settings = get_settings()
        if not settings.GEMINI_API_KEY:
            raise ProviderNotConfiguredError("GEMINI_API_KEY is not set.")

        url = f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent"
        contents = [{"role": "user" if m.role != "assistant" else "model", "parts": [{"text": m.content}]} for m in messages]

        payload = {
            "contents": contents,
            "generationConfig": {"maxOutputTokens": kwargs.get("max_tokens", 8192)},
        }
        headers = {"Content-Type": "application/json"}
        params = {"key": settings.GEMINI_API_KEY}

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(url, json=payload, headers=headers, params=params)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Gemini request failed: {exc}") from exc

        data = resp.json()
        text = data["candidates"][0]["content"]["parts"][0]["text"]
        tokens = data.get("usageMetadata", {}).get("totalTokenCount", 0)
        return LLMResult(text=text, model=model, provider=self.name, tokens_used=tokens, raw=data)
