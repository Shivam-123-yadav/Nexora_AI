import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ("organizations", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="AIUsageLog",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("feature", models.CharField(choices=[("chat", "Chat"), ("image", "Image"), ("audio", "Audio"), ("video", "Video"), ("research", "Research"), ("coding", "Coding"), ("documents", "Documents"), ("agents", "Agents"), ("workflows", "Workflows")], max_length=20)),
                ("provider", models.CharField(help_text="e.g. openai, anthropic, gemini", max_length=50)),
                ("model", models.CharField(help_text="e.g. gpt-4o, claude-sonnet-5", max_length=100)),
                ("tokens_used", models.PositiveIntegerField(default=0)),
                ("cost_credits", models.PositiveIntegerField(default=0)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("organization", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="ai_usage_logs", to="organizations.organization")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="ai_usage_logs", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "db_table": "ai_usage_logs",
                "ordering": ["-created_at"],
            },
        ),
        migrations.AddIndex(
            model_name="aiusagelog",
            index=models.Index(fields=["user", "created_at"], name="ai_usage_lo_user_id_5e6f9c_idx"),
        ),
    ]
