from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("documents", "0002_project")]

    operations = [
        migrations.AddField(
            model_name="document",
            name="extracted_text",
            field=models.TextField(blank=True),
        ),
        migrations.AddField(
            model_name="document",
            name="metadata",
            field=models.JSONField(blank=True, default=dict),
        ),
    ]