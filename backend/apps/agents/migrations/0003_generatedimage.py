import django.db.models.deletion
import uuid
from django.conf import settings
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("agents", "0002_seed_default_agents"),
        ("projects", "0002_project_instructions"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="GeneratedImage",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("prompt", models.TextField()),
                ("provider", models.CharField(blank=True, max_length=50)),
                ("model", models.CharField(blank=True, max_length=100)),
                ("status", models.CharField(choices=[("queued", "Queued"), ("processing", "Processing"), ("completed", "Completed"), ("failed", "Failed")], default="queued", max_length=20)),
                ("output_url", models.TextField(blank=True)),
                ("error_message", models.CharField(blank=True, max_length=500)),
                ("request_id", models.CharField(max_length=255)),
                ("cost_credits", models.PositiveIntegerField(default=0)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("project", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="generated_images", to="projects.project")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="generated_images", to=settings.AUTH_USER_MODEL)),
            ],
            options={"db_table": "generated_images", "ordering": ["-created_at"]},
        ),
        migrations.AddConstraint(
            model_name="generatedimage",
            constraint=models.UniqueConstraint(fields=("user", "request_id"), name="unique_generated_image_request"),
        ),
    ]