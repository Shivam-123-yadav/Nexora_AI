"""Shared choice/constant values used across multiple apps."""

PLAN_FREE = "free"
PLAN_PRO = "pro"
PLAN_POWER = "power"

PLAN_CHOICES = [
    (PLAN_FREE, "Free"),
    (PLAN_PRO, "Pro"),
    (PLAN_POWER, "Power"),
]

DEFAULT_PLAN_CREDITS = {
    PLAN_FREE: 200,
    PLAN_PRO: 5000,
    PLAN_POWER: 20000,
}

MEMBERSHIP_OWNER = "owner"
MEMBERSHIP_ADMIN = "admin"
MEMBERSHIP_MEMBER = "member"

MEMBERSHIP_ROLE_CHOICES = [
    (MEMBERSHIP_OWNER, "Owner"),
    (MEMBERSHIP_ADMIN, "Admin"),
    (MEMBERSHIP_MEMBER, "Member"),
]

MESSAGE_ROLE_CHOICES = [
    ("user", "User"),
    ("assistant", "Assistant"),
    ("system", "System"),
]

DOCUMENT_TYPE_CHOICES = [
    ("PDF", "PDF"),
    ("DOCX", "DOCX"),
    ("CSV", "CSV"),
    ("XLSX", "XLSX"),
    ("TXT", "TXT"),
]

DOCUMENT_STATUS_CHOICES = [
    ("Processing", "Processing"),
    ("Ready", "Ready"),
    ("Failed", "Failed"),
]

AGENT_COLOR_CHOICES = [
    ("nova", "Nova"),
    ("signal", "Signal"),
    ("ember", "Ember"),
]

NOTIFICATION_TYPE_CHOICES = [
    ("info", "Info"),
    ("success", "Success"),
    ("warning", "Warning"),
    ("error", "Error"),
]
