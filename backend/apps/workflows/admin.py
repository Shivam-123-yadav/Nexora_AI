from django.contrib import admin

from .models import Workflow, WorkflowRun


class WorkflowRunInline(admin.TabularInline):
    model = WorkflowRun
    extra = 0
    readonly_fields = ["id", "status", "started_at", "finished_at"]


@admin.register(Workflow)
class WorkflowAdmin(admin.ModelAdmin):
    list_display = ["name", "owner", "status", "updated_at"]
    list_filter = ["status"]
    inlines = [WorkflowRunInline]
