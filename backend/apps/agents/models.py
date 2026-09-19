import uuid
from pathlib import Path

from django.conf import settings
from django.db import models

from apps.organizations.models import Organization
from common.constants import AGENT_COLOR_CHOICES
from common.validators import validate_audio_extension, validate_audio_size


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


class GeneratedImage(models.Model):
    STATUS_CHOICES = [("queued", "Queued"), ("processing", "Processing"), ("completed", "Completed"), ("failed", "Failed")]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="generated_images")
    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, null=True, blank=True, related_name="generated_images")
    prompt = models.TextField()
    provider = models.CharField(max_length=50, blank=True)
    model = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="queued")
    output_url = models.TextField(blank=True)
    error_message = models.CharField(max_length=500, blank=True)
    request_id = models.CharField(max_length=255)
    cost_credits = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "generated_images"
        ordering = ["-created_at"]
        constraints = [models.UniqueConstraint(fields=["user", "request_id"], name="unique_generated_image_request")]


def audio_upload_path(instance, filename):
    return f"audio/{instance.user_id}/{uuid.uuid4()}{Path(filename).suffix.lower()}"


class AudioRecord(models.Model):
    KIND_CHOICES = [("stt", "Speech to text"), ("tts", "Text to speech")]
    STATUS_CHOICES = [("queued", "Queued"), ("processing", "Processing"), ("completed", "Completed"), ("failed", "Failed")]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="audio_records")
    project = models.ForeignKey("projects.Project", on_delete=models.CASCADE, null=True, blank=True, related_name="audio_records")
    kind = models.CharField(max_length=3, choices=KIND_CHOICES)
    source_file = models.FileField(upload_to=audio_upload_path, blank=True, null=True, validators=[validate_audio_extension, validate_audio_size])
    original_filename = models.CharField(max_length=255, blank=True)
    input_text = models.TextField(blank=True)
    transcript = models.TextField(blank=True)
    output_reference = models.TextField(blank=True)
    provider = models.CharField(max_length=50, blank=True)
    model = models.CharField(max_length=100, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="queued")
    error_message = models.CharField(max_length=500, blank=True)
    request_id = models.CharField(max_length=255)
    cost_credits = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "audio_records"
        ordering = ["-created_at"]
        constraints = [models.UniqueConstraint(fields=["user", "request_id"], name="unique_audio_request")]
