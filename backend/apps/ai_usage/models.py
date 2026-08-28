import uuid

from django.conf import settings
from django.db import models

from apps.organizations.models import Organization

FEATURE_CHOICES = [
    ("chat", "Chat"),
    ("image", "Image"),
    ("audio", "Audio"),
    ("video", "Video"),
    ("research", "Research"),
    ("coding", "Coding"),
    ("documents", "Documents"),
    ("agents", "Agents"),
    ("workflows", "Workflows"),
]


class AIUsageLog(models.Model):
    """One row per AI provider call, for analytics + credit-cost accounting."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="ai_usage_logs")
    organization = models.ForeignKey(Organization, on_delete=models.SET_NULL, null=True, blank=True, related_name="ai_usage_logs")
    feature = models.CharField(max_length=20, choices=FEATURE_CHOICES)
    provider = models.CharField(max_length=50, help_text="e.g. openai, anthropic, gemini")
    model = models.CharField(max_length=100, help_text="e.g. gpt-4o, claude-sonnet-5")
    tokens_used = models.PositiveIntegerField(default=0)
    cost_credits = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ai_usage_logs"
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["user", "created_at"])]

    def __str__(self):
        return f"{self.user} {self.feature}/{self.provider}:{self.model}"
