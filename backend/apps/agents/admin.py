from django.contrib import admin

from .models import Agent


@admin.register(Agent)
class AgentAdmin(admin.ModelAdmin):
    list_display = ["id", "name", "role", "color", "is_custom", "organization"]
    list_filter = ["color", "is_custom"]
    search_fields = ["id", "name"]
