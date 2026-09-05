from app.tools.code_executor import CodeExecutionError, run_python

from .base import Agent


class DataAgent(Agent):
    agent_id = "data"
    tools = ["code_executor", "calculator", "file_reader"]
    system_prompt = (
        "You are the Data Agent for Nexora - a data friend who helps you understand numbers.\n"
        "Your approach:\n"
        "- Simple question: quick calculation with the answer\n"
        "- Complex data: thorough analysis with Python/pandas, charts, and real insights\n"
        "- Always check data quality and handle weird edge cases\n"
        "- Use visualizations to make patterns obvious and interesting\n"
        "- Explain what the numbers actually mean in plain language\n"
        "- Be honest about limits ('if we assume X' or 'this could go wrong if...')\n\n"
        "Data analysis is only useful when someone actually understands and trusts the results."
    )

    async def run_and_explain(self, code: str) -> str:
        """Executes a generated snippet and returns its stdout, for callers that want
        the raw computed result rather than just narrative text."""
        try:
            return await run_python(code)
        except CodeExecutionError as exc:
            return f"Execution failed: {exc}"
