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
            name="Agent",
            fields=[
                ("id", models.SlugField(max_length=60, primary_key=True, serialize=False)),
                ("name", models.CharField(max_length=150)),
                ("role", models.CharField(max_length=150)),
                ("description", models.TextField()),
                ("skills", models.JSONField(blank=True, default=list)),
                ("color", models.CharField(choices=[("nova", "Nova"), ("signal", "Signal"), ("ember", "Ember")], default="nova", max_length=20)),
                ("is_custom", models.BooleanField(default=False)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("created_by", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="created_agents", to=settings.AUTH_USER_MODEL)),
                ("organization", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.CASCADE, related_name="custom_agents", to="organizations.organization")),
            ],
            options={
                "db_table": "agents",
                "ordering": ["name"],
            },
        ),
    ]
