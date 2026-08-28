"""Dispatches an agent-run request to the right specialist agent implementation."""
from app.core.exceptions import ValidationFailedError

from .coding import CodingAgent
from .creative import CreativeAgent
from .critic import CriticAgent
from .data import DataAgent
from .document import DocumentAgent
from .planning import PlanningAgent
from .research import ResearchAgent
from .writing import WritingAgent

AGENT_REGISTRY = {
    "research": ResearchAgent(),
    "coding": CodingAgent(),
    "document": DocumentAgent(),
    "writing": WritingAgent(),
    "creative": CreativeAgent(),
    "data": DataAgent(),
    "planning": PlanningAgent(),
    "critic": CriticAgent(),
}


class AgentManager:
    def get(self, agent_id: str):
        agent = AGENT_REGISTRY.get(agent_id)
        if agent is None:
            raise ValidationFailedError(f"Unknown agent_id '{agent_id}'. Available: {list(AGENT_REGISTRY)}")
        return agent

    async def run(self, agent_id: str, input_text: str, context: dict | None = None) -> str:
        agent = self.get(agent_id)
        return await agent.run(input_text, context)


agent_manager = AgentManager()
