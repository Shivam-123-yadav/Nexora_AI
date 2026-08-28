from .base import Agent


class PlanningAgent(Agent):
    agent_id = "planning"
    tools = []
    system_prompt = (
        "You are the Planning Agent for Nexora AI. Break the user's goal into an ordered, "
        "numbered list of concrete steps. Where a step is best done by a specialist agent "
        "(research, coding, writing, document, creative, data), name which agent should "
        "own it."
    )
