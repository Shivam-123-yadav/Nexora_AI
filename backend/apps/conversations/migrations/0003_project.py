import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [
        ("conversations", "0002_soft_delete"),
        ("projects", "0002_project_instructions"),
    ]

    operations = [
        migrations.AddField(
            model_name="chatthread",
            name="project",
            field=models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="chat_threads", to="projects.project"),
        ),
    ]