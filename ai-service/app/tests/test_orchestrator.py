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
