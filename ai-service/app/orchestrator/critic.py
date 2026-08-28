"""Step 5: self-critique pass via the Critic Agent, used for complex tasks."""
from app.agents.critic import CriticAgent

_critic_agent = CriticAgent()


async def critique(original_input: str, output: str) -> str:
    return await _critic_agent.run(
        f"Original request:\n{original_input}\n\nProposed answer:\n{output}"
    )
