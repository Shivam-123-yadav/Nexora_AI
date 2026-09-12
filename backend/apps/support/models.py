import uuid

from django.conf import settings
from django.db import models


class SupportTicket(models.Model):
    CATEGORY_CHOICES = [(value, value.replace("_", " ").title()) for value in ("billing", "technical", "ai_generation", "account", "bug", "other")]
    PRIORITY_CHOICES = [(value, value.title()) for value in ("low", "medium", "high", "urgent")]
    STATUS_CHOICES = [(value, value.replace("_", " ").title()) for value in ("open", "in_progress", "waiting_for_user", "resolved", "closed")]

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="support_tickets")
    subject = models.CharField(max_length=200)
    description = models.TextField()
    category = models.CharField(max_length=30, choices=CATEGORY_CHOICES, default="other")
    priority = models.CharField(max_length=10, choices=PRIORITY_CHOICES, default="medium")
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default="open")
    assigned_admin = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name="assigned_support_tickets")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "support_tickets"
        ordering = ["-updated_at"]
        indexes = [models.Index(fields=["status", "priority", "updated_at"]), models.Index(fields=["user", "created_at"])]


class TicketMessage(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    ticket = models.ForeignKey(SupportTicket, on_delete=models.CASCADE, related_name="messages")
    sender = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="support_messages")
    message = models.TextField()
    attachment_reference = models.CharField(max_length=500, blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "support_ticket_messages"
        ordering = ["created_at"]
        indexes = [models.Index(fields=["ticket", "created_at"])]