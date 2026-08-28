"""Combines multiple judged candidates into a ranked list."""
from dataclasses import dataclass


@dataclass
class ScoredCandidate:
    provider: str
    model: str
    answer: str
    score: int
    reason: str


def rank(candidates: list[ScoredCandidate]) -> list[ScoredCandidate]:
    return sorted(candidates, key=lambda c: c.score, reverse=True)


def best(candidates: list[ScoredCandidate]) -> ScoredCandidate:
    if not candidates:
        raise ValueError("candidates must not be empty")
    return rank(candidates)[0]
