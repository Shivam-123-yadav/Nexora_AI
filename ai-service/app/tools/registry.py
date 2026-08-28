"""
Maps a tool name -> async callable, so agents can declare which tools
they're allowed to use by name (see app.agents.base.Agent.tools).
"""
from .browser import fetch_page_text
from .calculator import calculate
from .code_executor import run_python
from .file_reader import read_file
from .web_search import web_search

TOOL_REGISTRY = {
    "web_search": web_search,
    "calculator": calculate,
    "code_executor": run_python,
    "file_reader": read_file,
    "browser": fetch_page_text,
}


def get_tool(name: str):
    tool = TOOL_REGISTRY.get(name)
    if tool is None:
        raise KeyError(f"Unknown tool '{name}'. Available: {list(TOOL_REGISTRY)}")
    return tool
