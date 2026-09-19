import django.core.validators
import django.db.models.deletion
import uuid
from django.conf import settings
from django.db import migrations, models
import common.validators
from apps.agents.models import audio_upload_path


class Migration(migrations.Migration):
    dependencies = [("agents", "0003_generatedimage"), ("projects", "0002_project_instructions"), migrations.swappable_dependency(settings.AUTH_USER_MODEL)]

    operations = [
        migrations.CreateModel(
            name="AudioRecord",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("kind", models.CharField(choices=[("stt", "Speech to text"), ("tts", "Text to speech")], max_length=3)),
                ("source_file", models.FileField(blank=True, null=True, upload_to=audio_upload_path, validators=[common.validators.validate_audio_extension, common.validators.validate_audio_size])),
                ("original_filename", models.CharField(blank=True, max_length=255)),
                ("input_text", models.TextField(blank=True)),
                ("transcript", models.TextField(blank=True)),
                ("output_reference", models.TextField(blank=True)),
                ("provider", models.CharField(blank=True, max_length=50)),
                ("model", models.CharField(blank=True, max_length=100)),
                ("status", models.CharField(choices=[("queued", "Queued"), ("processing", "Processing"), ("completed", "Completed"), ("failed", "Failed")], default="queued", max_length=20)),
                ("error_message", models.CharField(blank=True, max_length=500)),
                ("request_id", models.CharField(max_length=255)),
                ("cost_credits", models.PositiveIntegerField(default=0)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("project", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="audio_records", to="projects.project")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="audio_records", to=settings.AUTH_USER_MODEL)),
            ],
            options={"db_table": "audio_records", "ordering": ["-created_at"]},
        ),
        migrations.AddConstraint(model_name="audiorecord", constraint=models.UniqueConstraint(fields=("user", "request_id"), name="unique_audio_request")),
    ]