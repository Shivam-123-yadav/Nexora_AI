import httpx

from app.core.config import get_settings
from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.llm import BaseLLMProvider, LLMMessage, LLMResult

API_URL = "https://api.anthropic.com/v1/messages"
ANTHROPIC_VERSION = "2023-06-01"


class AnthropicProvider(BaseLLMProvider):
    name = "anthropic"

    async def chat(self, messages: list[LLMMessage], model: str = "claude-sonnet-5", **kwargs) -> LLMResult:
        settings = get_settings()
        if not settings.ANTHROPIC_API_KEY:
            raise ProviderNotConfiguredError("ANTHROPIC_API_KEY is not set.")

        system_prompt = "\n".join(m.content for m in messages if m.role == "system")
        turns = [{"role": m.role, "content": m.content} for m in messages if m.role != "system"]

        payload = {
            "model": model,
            "system": system_prompt or None,
            "messages": turns,
            "max_tokens": kwargs.get("max_tokens", 2048),
        }
        headers = {
            "x-api-key": settings.ANTHROPIC_API_KEY,
            "anthropic-version": ANTHROPIC_VERSION,
        }
        if settings.ANTHROPIC_WORKSPACE_ID:
            headers["anthropic-workspace-id"] = settings.ANTHROPIC_WORKSPACE_ID

        async with httpx.AsyncClient(timeout=60.0) as client:
            try:
                resp = await client.post(API_URL, json=payload, headers=headers)
                resp.raise_for_status()
            except httpx.HTTPError as exc:
                raise ProviderUnavailableError(f"Anthropic request failed: {exc}") from exc

        data = resp.json()
        text = "".join(block.get("text", "") for block in data.get("content", []))
        tokens = data.get("usage", {}).get("input_tokens", 0) + data.get("usage", {}).get("output_tokens", 0)
        return LLMResult(text=text, model=model, provider=self.name, tokens_used=tokens, raw=data)
