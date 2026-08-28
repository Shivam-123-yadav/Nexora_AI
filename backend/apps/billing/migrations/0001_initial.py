import uuid

from django.conf import settings
import django.db.models.deletion
from django.db import migrations, models


class Migration(migrations.Migration):

    initial = True

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="Plan",
            fields=[
                ("id", models.CharField(choices=[("free", "Free"), ("pro", "Pro"), ("team", "Team")], max_length=20, primary_key=True, serialize=False)),
                ("name", models.CharField(max_length=50)),
                ("price_display", models.CharField(help_text="e.g. '₹1,499'", max_length=30)),
                ("cadence", models.CharField(default="/ month", max_length=30)),
                ("description", models.TextField(blank=True)),
                ("features", models.JSONField(default=list)),
                ("credit_allowance", models.PositiveIntegerField()),
                ("highlighted", models.BooleanField(default=False)),
            ],
            options={
                "db_table": "billing_plans",
            },
        ),
        migrations.CreateModel(
            name="BillingTransaction",
            fields=[
                ("id", models.UUIDField(default=uuid.uuid4, editable=False, primary_key=True, serialize=False)),
                ("description", models.CharField(max_length=255)),
                ("credits", models.IntegerField(help_text="Negative = debit, positive = credit/top-up")),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("user", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="billing_transactions", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "db_table": "billing_transactions",
                "ordering": ["-created_at"],
            },
        ),
    ]
