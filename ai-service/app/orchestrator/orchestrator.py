"""
Ties the full pipeline together:

  User Goal -> Understanding (task_analyzer) -> Planning (planner, if complex)
  -> Model/Agent Selection (task_analyzer + router) -> Execution (task_executor)
  -> Verification (validator) -> Self-Critique (critic, if complex)
  -> Improvement (synthesizer) -> Final Result

This is what apps.conversations.services.request_ai_reply (Django) calls
via POST /api/v1/chat.
"""
import logging

from app.memory.manager import append_turn
from app.memory.retrieval import build_context_block

from . import critic, planner, synthesizer, task_executor, validator
from .task_analyzer import analyze

logger = logging.getLogger(__name__)


async def run(thread_id: str, input_text: str, project_instructions: str | None = None) -> dict:
    analysis = analyze(input_text)
    context = {"memory": await build_context_block(thread_id)}
    if project_instructions:
        context["project_instructions"] = project_instructions

    plan = None
    if analysis.complexity == "complex":
        plan = await planner.build_plan(input_text)
        context["plan"] = plan

    draft = await task_executor.execute(input_text, analysis, context)

    valid, reason = validator.is_valid_output(draft)
    if not valid:
        logger.warning("Orchestrator: draft failed validation (%s), retrying once.", reason)
        draft = await task_executor.execute(input_text, analysis, context)

    final_output = draft
    critique_notes = None
    if analysis.complexity == "complex":
        critique_notes = await critic.critique(input_text, draft)
        final_output = await synthesizer.synthesize(input_text, draft, critique_notes)

    await append_turn(thread_id, "user", input_text)
    await append_turn(thread_id, "assistant", final_output)

    return {
        "reply": final_output,
        "task_type": analysis.task_type,
        "complexity": analysis.complexity,
        "agent_used": analysis.suggested_agent,
        "provider": context.get("provider", "unknown"),
        "model": context.get("model", "auto"),
        "plan": plan,
        "critique": critique_notes,
    }
