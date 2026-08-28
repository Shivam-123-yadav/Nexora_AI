from django.db import migrations

DEFAULT_AGENTS = [
    dict(id="research", name="Research Agent", role="Finds and verifies",
         description="Runs live web research, collects sources, and cross-checks facts before writing a report.",
         skills=["Web research", "Source collection", "Fact comparison", "Report writing"], color="signal"),
    dict(id="coding", name="Coding Agent", role="Ships and reviews code",
         description="Generates, debugs, and refactors code, then writes the tests and docs to go with it.",
         skills=["Code generation", "Debugging", "Refactoring", "Test generation"], color="nova"),
    dict(id="document", name="Document Agent", role="Reads your files",
         description="Understands PDFs, DOCX, CSV and XLSX, and answers questions grounded in the source.",
         skills=["PDF & DOCX analysis", "Summarization", "Data extraction", "Comparison"], color="nova"),
    dict(id="writing", name="Writing Agent", role="Drafts in your voice",
         description="Produces blogs, emails, resumes and marketing copy tuned to tone and audience.",
         skills=["Blog & email", "Resume & docs", "Marketing copy", "Social content"], color="ember"),
    dict(id="creative", name="Creative Agent", role="Generates and edits visuals",
         description="Turns prompts into images, edits existing ones, and explores creative concepts fast.",
         skills=["Image generation", "Image editing", "Concepting", "Video workflows"], color="signal"),
    dict(id="data", name="Data Agent", role="Turns rows into answers",
         description="Cleans messy spreadsheets, builds charts, and writes the SQL to get there.",
         skills=["Data cleaning", "Charts", "SQL generation", "Insights"], color="nova"),
    dict(id="planning", name="Planning Agent", role="Breaks work into steps",
         description="Decomposes goals into a plan, a roadmap, and a workflow the other agents can run.",
         skills=["Task decomposition", "Roadmaps", "Workflows"], color="ember"),
    dict(id="critic", name="Critic Agent", role="Checks the work",
         description="Verifies output quality, flags errors, and scores results before you ever see them.",
         skills=["Verification", "Error detection", "Quality scoring"], color="signal"),
]


def seed_agents(apps, schema_editor):
    Agent = apps.get_model("agents", "Agent")
    for data in DEFAULT_AGENTS:
        Agent.objects.update_or_create(id=data["id"], defaults={**data, "is_custom": False})


def unseed_agents(apps, schema_editor):
    Agent = apps.get_model("agents", "Agent")
    Agent.objects.filter(id__in=[d["id"] for d in DEFAULT_AGENTS], is_custom=False).delete()


class Migration(migrations.Migration):

    dependencies = [
        ("agents", "0001_initial"),
    ]

    operations = [
        migrations.RunPython(seed_agents, unseed_agents),
    ]
