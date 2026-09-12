import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]
    operations = [migrations.CreateModel(name="SecurityEvent", fields=[
        ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
        ("event", models.CharField(db_index=True, max_length=80)), ("status", models.CharField(choices=[("success", "Success"), ("failure", "Failure"), ("blocked", "Blocked"), ("info", "Info")], db_index=True, default="info", max_length=20)),
        ("metadata", models.JSONField(blank=True, default=dict)), ("ip_address", models.GenericIPAddressField(blank=True, null=True)), ("user_agent", models.CharField(blank=True, default="", max_length=500)), ("created_at", models.DateTimeField(auto_now_add=True, db_index=True)),
        ("user", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="security_events", to=settings.AUTH_USER_MODEL)),
    ], options={"db_table": "security_events", "ordering": ["-created_at"]}),
    migrations.AddIndex(model_name="securityevent", index=models.Index(fields=["event", "status", "created_at"], name="security_ev_event_0d2e16_idx")),
    migrations.AddIndex(model_name="securityevent", index=models.Index(fields=["user", "created_at"], name="security_ev_user_id_0d4bb0_idx"))]