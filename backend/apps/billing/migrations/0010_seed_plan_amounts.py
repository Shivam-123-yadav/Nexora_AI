from django.db import migrations


def seed_plan_amounts(apps, schema_editor):
    Plan = apps.get_model("billing", "Plan")
    Plan.objects.filter(id="free").update(amount_paise=0)
    Plan.objects.filter(id="pro").update(amount_paise=29900)
    Plan.objects.filter(id="power").update(amount_paise=69900)


class Migration(migrations.Migration):
    dependencies = [("billing", "0009_billingtransaction_amount_paise_and_more")]

    operations = [migrations.RunPython(seed_plan_amounts, migrations.RunPython.noop)]