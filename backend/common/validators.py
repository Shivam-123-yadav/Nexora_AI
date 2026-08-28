from django.core.exceptions import ValidationError

ALLOWED_DOCUMENT_EXTENSIONS = ["pdf", "docx", "csv", "xlsx", "txt"]
MAX_DOCUMENT_SIZE_MB = 25


def validate_document_extension(value):
    ext = value.name.rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_DOCUMENT_EXTENSIONS:
        raise ValidationError(f"Unsupported file type '.{ext}'. Allowed: {ALLOWED_DOCUMENT_EXTENSIONS}")


def validate_document_size(value):
    limit = MAX_DOCUMENT_SIZE_MB * 1024 * 1024
    if value.size > limit:
        raise ValidationError(f"File too large. Max size is {MAX_DOCUMENT_SIZE_MB}MB.")
