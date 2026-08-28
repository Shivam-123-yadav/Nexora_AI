import uuid

from django.conf import settings
from django.db import models

from apps.organizations.models import Organization
from common.constants import AGENT_COLOR_CHOICES


class Agent(models.Model):
    """Matches frontend `AgentDef` type. Seeded defaults + user-created custom agents."""

    id = models.SlugField(primary_key=True, max_length=60)
    name = models.CharField(max_length=150)
    role = models.CharField(max_length=150)
    description = models.TextField()
    skills = models.JSONField(default=list, blank=True)
    color = models.CharField(max_length=20, choices=AGENT_COLOR_CHOICES, default="nova")

    is_custom = models.BooleanField(default=False)
    organization = models.ForeignKey(Organization, on_delete=models.CASCADE, null=True, blank=True, related_name="custom_agents")
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="created_agents")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "agents"
        ordering = ["name"]

    def __str__(self):
        return self.name
