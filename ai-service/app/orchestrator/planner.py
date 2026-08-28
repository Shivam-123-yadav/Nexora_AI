"""
Step 2: for complex, multi-part goals, ask the Planning Agent to break the
request into ordered steps before execution (mirrors apps.workflows on the
Django side, which can persist the resulting plan as a reusable Workflow).
"""
from app.agents.planning import PlanningAgent

_planning_agent = PlanningAgent()


async def build_plan(goal: str) -> str:
    return await _planning_agent.run(
        f"Goal: {goal}\n\nProduce a short, numbered plan (max 6 steps)."
    )
