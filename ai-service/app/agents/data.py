from app.tools.code_executor import CodeExecutionError, run_python

from .base import Agent


class DataAgent(Agent):
    agent_id = "data"
    tools = ["code_executor", "calculator", "file_reader"]
    system_prompt = (
        "You are the Data Agent for Nexora AI. Write pandas/Python snippets to clean, "
        "analyze, or chart the data described, and explain the resulting insight in "
        "plain language."
    )

    async def run_and_explain(self, code: str) -> str:
        """Executes a generated snippet and returns its stdout, for callers that want
        the raw computed result rather than just narrative text."""
        try:
            return await run_python(code)
        except CodeExecutionError as exc:
            return f"Execution failed: {exc}"
