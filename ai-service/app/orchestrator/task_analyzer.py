"""
Step 1 of the orchestration pipeline: classify the incoming request so the
rest of the pipeline knows which agent(s) and how much model power to use.
"""
from dataclasses import dataclass

KEYWORD_TASK_TYPES = {
    "research": ["research", "find out", "look up", "latest news", "sources", "summarize"],
    "coding": ["code", "function", "bug", "debug", "refactor", "script", "optimize"],
    "documents": ["document", "pdf", "this file", "summarize the file"],
    "creative": ["image", "picture", "draw", "logo", "illustration"],
    "data": ["csv", "spreadsheet", "chart", "analyze the data", "sql"],
    "writing": ["blog", "email", "essay", "resume", "write a"],
    "planning": ["plan", "roadmap", "steps to", "break down"],
}

COMPLEXITY_SIGNALS = ["step by step", "in depth", "comprehensive", "thorough", "compare", "analyze deeply"]


@dataclass
class TaskAnalysis:
    task_type: str
    complexity: str  # "simple" | "complex"
    suggested_agent: str | None


def analyze(input_text: str) -> TaskAnalysis:
    lowered = input_text.lower()

    task_type = "chat"
    for candidate_type, keywords in KEYWORD_TASK_TYPES.items():
        if any(kw in lowered for kw in keywords):
            task_type = candidate_type
            break

    complexity = "complex" if (len(input_text) > 600 or any(s in lowered for s in COMPLEXITY_SIGNALS)) else "simple"
    suggested_agent = task_type if task_type in (
        "research", "coding", "documents", "creative", "data", "writing", "planning"
    ) else None
    if suggested_agent == "documents":
        suggested_agent = "document"

    return TaskAnalysis(task_type=task_type, complexity=complexity, suggested_agent=suggested_agent)
