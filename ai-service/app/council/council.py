"""
The AI Council: for complex/high-stakes tasks (Pro/Team plan feature), asks
several LLM providers the same question in parallel, has a judge model
score each answer, and returns the best one — with the runner-up scores
attached for transparency.
"""
import asyncio
import logging

from app.core.exceptions import ProviderNotConfiguredError, ProviderUnavailableError
from app.providers.base.llm import LLMMessage
from app.providers.registry import get_llm_provider
from app.router.model_router import COMPLEX_MODEL_BY_PROVIDER

from .judge import judge_answer
from .scoring import ScoredCandidate, rank

logger = logging.getLogger(__name__)

DEFAULT_COUNCIL_MEMBERS = ["openai", "anthropic", "gemini"]


async def _ask_member(provider_name: str, question: str) -> ScoredCandidate | None:
    try:
        provider = get_llm_provider(provider_name)
        model = COMPLEX_MODEL_BY_PROVIDER.get(provider_name, "gpt-4o")
        result = await provider.chat([LLMMessage(role="user", content=question)], model=model)
        score, reason = await judge_answer(question, result.text)
        return ScoredCandidate(provider=provider_name, model=model, answer=result.text, score=score, reason=reason)
    except (ProviderNotConfiguredError, ProviderUnavailableError) as exc:
        logger.warning("Council member '%s' unavailable: %s", provider_name, exc)
        return None


async def deliberate(question: str, members: list[str] | None = None) -> dict:
    members = members or DEFAULT_COUNCIL_MEMBERS
    results = await asyncio.gather(*(_ask_member(m, question) for m in members))
    candidates = [c for c in results if c is not None]

    if not candidates:
        raise ProviderUnavailableError("No Council member providers are configured/reachable.")

    ranked = rank(candidates)
    winner = ranked[0]
    return {
        "answer": winner.answer,
        "winning_provider": winner.provider,
        "winning_model": winner.model,
        "score": winner.score,
        "runner_up": [
            {"provider": c.provider, "model": c.model, "score": c.score, "reason": c.reason} for c in ranked[1:]
        ],
    }
