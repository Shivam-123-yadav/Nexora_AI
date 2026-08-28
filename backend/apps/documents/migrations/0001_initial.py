import uuid

import django.db.models.deletion
from django.conf import settings
from django.db import migrations, models

import apps.documents.models
import common.validators


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        ("organizations", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Document",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("name", models.CharField(max_length=255)),
                ("file", models.FileField(upload_to=apps.documents.models.document_upload_path, validators=[common.validators.validate_document_extension, common.validators.validate_document_size])),
                ("type", models.CharField(choices=[("PDF", "PDF"), ("DOCX", "DOCX"), ("CSV", "CSV"), ("XLSX", "XLSX"), ("TXT", "TXT")], max_length=10)),
                ("size_bytes", models.PositiveBigIntegerField(default=0)),
                ("status", models.CharField(choices=[("Processing", "Processing"), ("Ready", "Ready"), ("Failed", "Failed")], default="Processing", max_length=20)),
                ("uploaded_at", models.DateTimeField(auto_now_add=True)),
                ("organization", models.ForeignKey(blank=True, null=True, on_delete=django.db.models.deletion.SET_NULL, related_name="documents", to="organizations.organization")),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="documents", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "db_table": "documents",
                "ordering": ["-uploaded_at"],
            },
        ),
    ]
