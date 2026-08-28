import logging
from datetime import datetime

from celery import shared_task

logger = logging.getLogger(__name__)


@shared_task(bind=True, max_retries=2)
def execute_workflow_task(self, run_id: str):
    """
    Executes each step of a Workflow in order, dispatching to the relevant
    agent via apps.agents.services.run_agent, and stores the combined result.
    """
    from django.utils import timezone

    from apps.agents.models import Agent
    from apps.agents.services import run_agent

    from .models import WorkflowRun

    try:
        run = WorkflowRun.objects.select_related("workflow").get(id=run_id)
        run.status = "running"
        run.save(update_fields=["status"])

        outputs = []
        for step in run.workflow.steps:
            agent_id = step.get("agent_id")
            instruction = step.get("instruction", "")
            try:
                agent = Agent.objects.get(id=agent_id)
                outputs.append({"agent_id": agent_id, "output": run_agent(agent, instruction)})
            except Agent.DoesNotExist:
                outputs.append({"agent_id": agent_id, "output": "Agent not found."})

        run.result = {"steps": outputs}
        run.status = "succeeded"
        run.finished_at = timezone.now()
        run.save(update_fields=["result", "status", "finished_at"])
    except WorkflowRun.DoesNotExist:
        logger.error("execute_workflow_task: run %s not found", run_id)
