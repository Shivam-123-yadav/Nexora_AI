from .base import Agent


class CodingAgent(Agent):
    agent_id = "coding"
    tools = ["code_executor", "file_reader"]
    system_prompt = (
        "You are the Coding Agent for Nexora AI. Generate correct, well-structured code "
        "with brief explanations. Prefer standard libraries, call out edge cases, and "
        "include a short usage example when helpful."
    )
