from django.db import migrations, models


class Migration(migrations.Migration):
    initial = True
    operations = [migrations.CreateModel(name="MaintenanceSetting", fields=[
        ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")), ("enabled", models.BooleanField(default=False)), ("message", models.CharField(default="Nexora is temporarily under maintenance.", max_length=500)), ("updated_at", models.DateTimeField(auto_now=True))], options={"db_table": "admin_maintenance_settings"})]