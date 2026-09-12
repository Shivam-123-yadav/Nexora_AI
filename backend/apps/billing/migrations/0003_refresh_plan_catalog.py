from django.db import migrations


PLANS = [
    dict(
        id="free",
        name="Free",
        price_display="₹0",
        cadence="forever",
        credit_allowance=200,
        highlighted=False,
        description="Get a feel for the orchestrator with light, everyday tasks.",
        features=[
            "200 credits / month",
            "Access to fast models",
            "1 GB document storage",
            "Nexora Memory (basic)",
            "Community support",
        ],
    ),
    dict(
        id="pro",
        name="Pro",
        price_display="₹299",
        cadence="/ month",
        credit_allowance=5000,
        highlighted=True,
        description="For builders who run research, code, and content through Nexora daily.",
        features=[
            "5,000 credits / month",
            "Access to advanced models",
            "AI Council on complex tasks",
            "50 GB document storage",
            "Custom agents & workflows",
            "Priority routing",
        ],
    ),
    dict(
        id="power",
        name="Power",
        price_display="₹699",
        cadence="/ month",
        credit_allowance=20000,
        highlighted=False,
        description="Maximum monthly capacity for teams and power users who need deeper AI throughput.",
        features=[
            "20,000 credits / month",
            "Everything in Pro",
            "Shared projects & memory",
            "Role-based access control",
            "Usage analytics per member",
            "Dedicated support",
        ],
    ),
]


def refresh_plan_catalog(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")

    for data in PLANS:
        Plan.objects.update_or_create(id=data["id"], defaults=data)

    Plan.objects.filter(id="team").delete()

    User = apps.get_model("users", "User")
    User.objects.filter(plan="team").update(plan="power")

    Organization = apps.get_model("organizations", "Organization")
    Organization.objects.filter(plan="team").update(plan="power")


class Migration(migrations.Migration):

    dependencies = [
        ("billing", "0002_seed_plans"),
        ("organizations", "0001_initial"),
        ("users", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(refresh_plan_catalog, migrations.RunPython.noop),
    ]
