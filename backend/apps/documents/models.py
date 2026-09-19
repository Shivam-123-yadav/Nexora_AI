import uuid

from django.conf import settings
from django.db import models

from apps.organizations.models import Organization
from apps.projects.models import Project
from common.constants import DOCUMENT_STATUS_CHOICES, DOCUMENT_TYPE_CHOICES
from common.validators import validate_document_extension, validate_document_size


def document_upload_path(instance, filename):
    return f"documents/{instance.user_id}/{uuid.uuid4()}_{filename}"


class Document(models.Model):
    """Matches frontend `DocumentItem` type."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="documents")
    organization = models.ForeignKey(Organization, on_delete=models.SET_NULL, null=True, blank=True, related_name="documents")
    project = models.ForeignKey(Project, on_delete=models.CASCADE, null=True, blank=True, related_name="documents")
    name = models.CharField(max_length=255)
    file = models.FileField(upload_to=document_upload_path, validators=[validate_document_extension, validate_document_size])
    type = models.CharField(max_length=10, choices=DOCUMENT_TYPE_CHOICES)
    size_bytes = models.PositiveBigIntegerField(default=0)
    status = models.CharField(max_length=20, choices=DOCUMENT_STATUS_CHOICES, default="Processing")
    extracted_text = models.TextField(blank=True)
    metadata = models.JSONField(default=dict, blank=True)
    uploaded_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "documents"
        ordering = ["-uploaded_at"]

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if self.file and not self.size_bytes:
            self.size_bytes = self.file.size
        if self.file and not self.type:
            ext = self.name.rsplit(".", 1)[-1].upper()
            self.type = ext if ext in dict(DOCUMENT_TYPE_CHOICES) else "TXT"
        super().save(*args, **kwargs)
