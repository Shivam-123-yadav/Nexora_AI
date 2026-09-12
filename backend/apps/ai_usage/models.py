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

USAGE_STATUS_CHOICES = [
    ("queued", "Queued"),
    ("processing", "Processing"),
    ("succeeded", "Succeeded"),
    ("failed", "Failed"),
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
    input_tokens = models.PositiveIntegerField(default=0)
    output_tokens = models.PositiveIntegerField(default=0)
    cost_credits = models.PositiveIntegerField(default=0)
    estimated_provider_cost = models.DecimalField(max_digits=12, decimal_places=6, null=True, blank=True)
    request_id = models.CharField(max_length=255, blank=True, default="", db_index=True)
    status = models.CharField(max_length=20, choices=USAGE_STATUS_CHOICES, default="succeeded", db_index=True)
    duration_ms = models.PositiveIntegerField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "ai_usage_logs"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user", "created_at"]),
            models.Index(fields=["provider", "feature", "created_at"]),
            models.Index(fields=["status", "created_at"]),
        ]

    def __str__(self):
        return f"{self.user} {self.feature}/{self.provider}:{self.model}"


class ProviderPricing(models.Model):
    """Admin-configurable pricing metadata; null rates mean cost is N/A."""

    UNIT_CHOICES = [
        ("1k_tokens", "Per 1K tokens"),
        ("1m_tokens", "Per 1M tokens"),
        ("image", "Per image"),
        ("video_second", "Per video second"),
        ("request", "Per request"),
        ("search_request", "Per search request"),
    ]

    provider = models.CharField(max_length=80)
    model = models.CharField(max_length=120, default="*")
    unit = models.CharField(max_length=30, choices=UNIT_CHOICES)
    rate = models.DecimalField(max_digits=12, decimal_places=6, null=True, blank=True)
    currency = models.CharField(max_length=3, default="USD")
    enabled = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "provider_pricing"
        constraints = [models.UniqueConstraint(fields=["provider", "model", "unit"], name="unique_provider_model_unit")]

    def __str__(self):
        return f"{self.provider}/{self.model} {self.unit}"
