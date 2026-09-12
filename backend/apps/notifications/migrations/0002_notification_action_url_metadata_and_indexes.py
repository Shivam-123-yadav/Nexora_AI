from django.db import migrations, models


class Migration(migrations.Migration):
    dependencies = [("notifications", "0001_initial")]

    operations = [
        migrations.AddField(model_name="notification", name="action_url", field=models.CharField(blank=True, default="", max_length=500)),
        migrations.AddField(model_name="notification", name="metadata", field=models.JSONField(blank=True, default=dict)),
        migrations.AddIndex(model_name="notification", index=models.Index(fields=["user", "is_read", "created_at"], name="notificati_user_id_5c79ca_idx")),
        migrations.AddIndex(model_name="notification", index=models.Index(fields=["user", "type", "created_at"], name="notificati_user_id_9a83b4_idx")),
    ]