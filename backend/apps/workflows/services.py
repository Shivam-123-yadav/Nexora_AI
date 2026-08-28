from .models import Workflow, WorkflowRun


def start_workflow_run(workflow: Workflow) -> WorkflowRun:
    run = WorkflowRun.objects.create(workflow=workflow, status="queued")
    from .tasks import execute_workflow_task

    execute_workflow_task.delay(str(run.id))
    return run
