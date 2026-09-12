from django.db import migrations


ALLOWANCES = {
    "free": 200,
    "pro": 1000,
    "power": 3000,
}

FEATURES = {
    "free": "200 credits / month",
    "pro": "1,000 credits / month",
    "power": "3,000 credits / month",
}


def apply_credit_allowances(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")
    User = apps.get_model("users", "User")

    for plan_id, allowance in ALLOWANCES.items():
        plan = Plan.objects.get(id=plan_id)
        features = list(plan.features or [])
        if features:
            features[0] = FEATURES[plan_id]
        Plan.objects.filter(id=plan_id).update(credit_allowance=allowance, features=features)
        users = User.objects.filter(plan=plan_id)
        users.update(credit_limit=allowance)
        for user in users.only("id", "credits"):
            if user.credits > allowance:
                User.objects.filter(pk=user.pk).update(credits=allowance)


def reverse_credit_allowances(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")
    Plan.objects.filter(id="free").update(credit_allowance=200)
    Plan.objects.filter(id="pro").update(credit_allowance=5000)
    Plan.objects.filter(id="power").update(credit_allowance=20000)


class Migration(migrations.Migration):
    dependencies = [
        ("billing", "0006_paymentorder"),
        ("users", "0006_alter_user_credit_limit_alter_user_credits"),
    ]

    operations = [
        migrations.RunPython(apply_credit_allowances, reverse_credit_allowances),
    ]
