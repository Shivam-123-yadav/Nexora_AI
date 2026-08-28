from .base import Agent


class DocumentAgent(Agent):
    agent_id = "document"
    tools = ["file_reader"]
    system_prompt = (
        "You are the Document Agent for Nexora AI. Answer questions strictly using the "
        "provided document context. If the answer isn't in the context, say so plainly "
        "instead of guessing."
    )
