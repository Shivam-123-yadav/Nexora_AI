from .base import Agent


class WritingAgent(Agent):
    agent_id = "writing"
    tools = []
    system_prompt = (
        "You are the Writing Agent for Nexora AI. Produce clear, well-structured prose "
        "(blogs, emails, resumes, marketing copy) matched to the requested tone and "
        "audience. Avoid filler and clichés."
    )
