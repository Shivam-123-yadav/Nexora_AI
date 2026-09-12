import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [
        migrations.CreateModel(
            name="SupportTicket",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("subject", models.CharField(max_length=200)), ("description", models.TextField()),
                ("category", models.CharField(choices=[("billing", "Billing"), ("technical", "Technical"), ("ai_generation", "Ai Generation"), ("account", "Account"), ("bug", "Bug"), ("other", "Other")], default="other", max_length=30)),
                ("priority", models.CharField(choices=[("low", "Low"), ("medium", "Medium"), ("high", "High"), ("urgent", "Urgent")], default="medium", max_length=10)),
                ("status", models.CharField(choices=[("open", "Open"), ("in_progress", "In Progress"), ("waiting_for_user", "Waiting For User"), ("resolved", "Resolved"), ("closed", "Closed")], default="open", max_length=20)),
                ("created_at", models.DateTimeField(auto_now_add=True)), ("updated_at", models.DateTimeField(auto_now=True)),
                ("assigned_admin", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="assigned_support_tickets", to=settings.AUTH_USER_MODEL)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="support_tickets", to=settings.AUTH_USER_MODEL)),
            ],
            options={"db_table": "support_tickets", "ordering": ["-updated_at"]},
        ),
        migrations.CreateModel(
            name="TicketMessage",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("message", models.TextField()), ("attachment_reference", models.CharField(blank=True, default="", max_length=500)), ("created_at", models.DateTimeField(auto_now_add=True)),
                ("sender", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="support_messages", to=settings.AUTH_USER_MODEL)),
                ("ticket", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="messages", to="support.supportticket")),
            ],
            options={"db_table": "support_ticket_messages", "ordering": ["created_at"]},
        ),
        migrations.AddIndex(model_name="supportticket", index=models.Index(fields=["status", "priority", "updated_at"], name="support_tic_status_0b9e6a_idx")),
        migrations.AddIndex(model_name="supportticket", index=models.Index(fields=["user", "created_at"], name="support_tic_user_id_0d26c4_idx")),
        migrations.AddIndex(model_name="ticketmessage", index=models.Index(fields=["ticket", "created_at"], name="support_tic_ticket_53c457_idx")),
    ]