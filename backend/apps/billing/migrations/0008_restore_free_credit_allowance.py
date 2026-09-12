from django.db import migrations


def restore_free_allowance(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")
    User = apps.get_model("users", "User")

    Plan.objects.filter(id="free").update(
        credit_allowance=200,
        features=[
            "200 credits / month",
            "Access to fast models",
            "1 GB document storage",
            "Nexora Memory (basic)",
            "Community support",
        ],
    )

    free_users = User.objects.filter(plan="free")
    free_users.update(credit_limit=200)
    for user in free_users.only("id", "credits"):
        if user.credits == 100 or user.credits > 200:
            User.objects.filter(pk=user.pk).update(credits=200)


class Migration(migrations.Migration):
    dependencies = [
        ("billing", "0007_apply_credit_allowances"),
    ]

    operations = [
        migrations.RunPython(restore_free_allowance, migrations.RunPython.noop),
    ]