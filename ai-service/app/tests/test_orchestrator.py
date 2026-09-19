import pytest
from unittest.mock import AsyncMock

from app.orchestrator.intent import resolve_intent
from app.orchestrator.task_analyzer import analyze
from app.orchestrator.validator import is_valid_output


def test_analyze_detects_coding_task():
    analysis = analyze("Please debug this Python function for me")
    assert analysis.task_type == "coding"
    assert analysis.suggested_agent == "coding"


def test_analyze_flags_complex_task_by_length():
    long_input = "Please do a thorough, in depth, comprehensive analysis. " * 5
    analysis = analyze(long_input)
    assert analysis.complexity == "complex"


def test_validator_rejects_empty_output():
    valid, reason = is_valid_output("   ")
    assert valid is False
    assert reason


def test_resume_followups_resolve_against_history():
    history = [{"role": "user", "content": "Give me feedback on my resume."}]

    assert "rating" in resolve_intent("rate it", history).text.lower()
    assert "rating" in resolve_intent("give me retting", history).text.lower()
    assert "resume" in resolve_intent("make it shorter", history).text.lower()


def test_coding_and_research_followups_keep_their_context():
    coding = [{"role": "user", "content": "Please fix this Python function."}]
    research = [{"role": "user", "content": "Research the latest battery technology."}]

    assert analyze(resolve_intent("optimize this", coding).text).task_type == "coding"
    assert analyze(resolve_intent("summarize it", research).text).task_type == "research"


def test_unrelated_followup_and_empty_history_are_not_rewritten():
    history = [{"role": "user", "content": "Give me feedback on my resume."}]

    assert resolve_intent("What is the weather today?", history).text == "What is the weather today?"
    assert resolve_intent("give me retting", []).text == "give me retting"


def test_long_history_uses_context_without_changing_the_message():
    history = [{"role": "user", "content": "Earlier discussion."}] * 40
    history.append({"role": "user", "content": "Review my resume."})

    resolved = resolve_intent("give me a rating", history)
    assert "resume" in resolved.text.lower()


@pytest.mark.asyncio
async def test_authoritative_history_works_when_redis_is_unavailable(monkeypatch):
    from app.orchestrator import orchestrator

    async def fail_if_called(_thread_id):
        raise AssertionError("Redis memory should not be required when history is supplied")

    monkeypatch.setattr(orchestrator, "build_context_block", fail_if_called)
    monkeypatch.setattr(orchestrator.task_executor, "execute", AsyncMock(return_value="ok"))
    monkeypatch.setattr(orchestrator, "append_turn", AsyncMock())

    result = await orchestrator.run(
        "thread-1",
        "give me retting",
        history=[{"role": "user", "content": "Give me feedback on my resume."}],
    )

    assert "rating" in result["resolved_intent"].lower()
