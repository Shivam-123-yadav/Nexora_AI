"""Asks a strong LLM to critique/score a single candidate answer."""
from app.core.config import get_settings
from app.providers.base.llm import LLMMessage
from app.router.provider_router import route_chat

JUDGE_SYSTEM_PROMPT = (
    "You are an impartial judge. Score the candidate answer from 1-10 on correctness, "
    "completeness and clarity. Reply in the exact format:\nSCORE: <number>\nREASON: <one sentence>"
)


async def judge_answer(question: str, candidate_answer: str, judge_provider: str | None = None) -> tuple[int, str]:
    settings = get_settings()
    messages = [
        LLMMessage(role="system", content=JUDGE_SYSTEM_PROMPT),
        LLMMessage(role="user", content=f"Question: {question}\n\nCandidate answer:\n{candidate_answer}"),
    ]
    result = await route_chat(messages, preferred_provider=judge_provider or settings.DEFAULT_LLM_PROVIDER, model=None)

    score = 5
    reason = result.text.strip()
    for line in result.text.splitlines():
        if line.upper().startswith("SCORE:"):
            try:
                score = int("".join(ch for ch in line.split(":", 1)[1] if ch.isdigit()) or 5)
            except ValueError:
                pass
        if line.upper().startswith("REASON:"):
            reason = line.split(":", 1)[1].strip()
    return score, reason
