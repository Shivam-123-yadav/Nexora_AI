import uuid

from django.conf import settings
from django.db import models


class SecurityEvent(models.Model):
    STATUS_CHOICES = [("success", "Success"), ("failure", "Failure"), ("blocked", "Blocked"), ("info", "Info")]
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="security_events")
    event = models.CharField(max_length=80, db_index=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="info", db_index=True)
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    user_agent = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        db_table = "security_events"
        ordering = ["-created_at"]
        indexes = [models.Index(fields=["event", "status", "created_at"]), models.Index(fields=["user", "created_at"])]