from django.db import migrations

PLANS = [
    dict(id="free", name="Free", price_display="₹0", cadence="forever", credit_allowance=200, highlighted=False,
         description="Get a feel for the orchestrator with light, everyday tasks.",
         features=["200 credits / month", "Access to fast models", "1 GB document storage",
                    "Nexora Memory (basic)", "Community support"]),
    dict(id="pro", name="Pro", price_display="₹299", cadence="/ month", credit_allowance=5000, highlighted=True,
         description="For builders who run research, code, and content through Nexora daily.",
         features=["5,000 credits / month", "Access to advanced models", "AI Council on complex tasks",
                    "50 GB document storage", "Custom agents & workflows", "Priority routing"]),
    dict(id="power", name="Power", price_display="₹699", cadence="/ month", credit_allowance=20000, highlighted=False,
         description="Maximum monthly capacity for teams and power users who need deeper AI throughput.",
         features=["20,000 credits / month", "Everything in Pro", "Shared projects & memory",
                    "Role-based access control", "Usage analytics per member", "Dedicated support"]),
]


def seed_plans(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")
    for data in PLANS:
        Plan.objects.update_or_create(id=data["id"], defaults=data)


def unseed_plans(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")
    Plan.objects.filter(id__in=[p["id"] for p in PLANS]).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("billing", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_plans, unseed_plans),
    ]
