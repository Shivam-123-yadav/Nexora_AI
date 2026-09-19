"""Resolve short follow-ups against the recent structured conversation."""
from dataclasses import dataclass
from difflib import get_close_matches


@dataclass
class ResolvedIntent:
    text: str
    context_type: str | None = None


FOLLOW_UP_MARKERS = (
    "it", "this", "that", "same", "shorter", "improve", "rate", "rating",
    "retting", "points", "what do you think", "summarize", "summary", "optimize",
)
TYPO_CANDIDATES = ("rate", "rating", "review", "feedback", "summary", "shorter", "optimize")


def resolve_intent(message: str, history: list[dict] | None = None) -> ResolvedIntent:
    text = message.strip()
    if not text or not history:
        return ResolvedIntent(text=text)

    context_type = _context_type(history)
    if not context_type or not _looks_like_follow_up(text):
        return ResolvedIntent(text=text, context_type=context_type)

    normalized = _normalize_follow_up(text)
    subject = {
        "resume": "the resume",
        "coding": "the previous coding solution",
        "research": "the previous research answer",
    }[context_type]
    return ResolvedIntent(text=f"{normalized} for {subject}.", context_type=context_type)


def _context_type(history: list[dict]) -> str | None:
    user_text = " ".join(
        str(turn.get("content", "")).lower()
        for turn in history
        if turn.get("role") == "user"
    )
    if any(term in user_text for term in ("resume", "cv", "curriculum vitae")):
        return "resume"
    if any(term in user_text for term in ("code", "function", "bug", "debug", "script")):
        return "coding"
    if any(term in user_text for term in ("research", "sources", "look up", "latest news")):
        return "research"
    return None


def _looks_like_follow_up(message: str) -> bool:
    lowered = message.lower()
    return len(lowered.split()) <= 8 and any(marker in lowered for marker in FOLLOW_UP_MARKERS)


def _normalize_follow_up(message: str) -> str:
    lowered = message.lower().strip().rstrip(".!?")
    normalized = " ".join(
        get_close_matches(word, TYPO_CANDIDATES, n=1, cutoff=0.65)[0]
        if get_close_matches(word, TYPO_CANDIDATES, n=1, cutoff=0.65)
        else word
        for word in lowered.split()
    )
    if normalized.startswith("give me rate"):
        return normalized.replace("give me rate", "Give me a rating", 1)
    if normalized in ("rate it", "give me a rate"):
        return "Give me a rating"
    if normalized == "make it shorter":
        return "Make the previous feedback shorter"
    if normalized in ("improve this", "improve it"):
        return "Improve the previous answer"
    if normalized == "what do you think":
        return "Give your assessment"
    if normalized == "give me points":
        return "Give me the key points"
    if normalized in ("summarize it", "give me a summary"):
        return "Summarize the previous answer"
    if normalized in ("optimize this", "optimize it"):
        return "Optimize the previous coding solution"
    return normalized[:1].upper() + normalized[1:]
