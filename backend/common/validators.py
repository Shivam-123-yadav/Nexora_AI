from django.core.exceptions import ValidationError

ALLOWED_DOCUMENT_EXTENSIONS = ["pdf", "docx", "csv", "xlsx", "txt"]
MAX_DOCUMENT_SIZE_MB = 25
ALLOWED_AUDIO_EXTENSIONS = ["mp3", "wav", "m4a", "ogg", "webm", "mp4", "mpeg"]
MAX_AUDIO_SIZE_MB = 25


def validate_audio_extension(value):
    if not value.name or not value.name.strip():
        raise ValidationError("An audio file is required.")
    ext = value.name.rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_AUDIO_EXTENSIONS:
        raise ValidationError("Unsupported audio file type.")


def validate_audio_size(value):
    if value.size == 0:
        raise ValidationError("The audio file is empty.")
    if value.size > MAX_AUDIO_SIZE_MB * 1024 * 1024:
        raise ValidationError(f"Audio file too large. Max size is {MAX_AUDIO_SIZE_MB}MB.")


def validate_document_extension(value):
    if not value.name or not value.name.strip():
        raise ValidationError("A file is required.")
    ext = value.name.rsplit(".", 1)[-1].lower()
    if ext not in ALLOWED_DOCUMENT_EXTENSIONS:
        raise ValidationError(f"Unsupported file type '.{ext}'. Allowed: {ALLOWED_DOCUMENT_EXTENSIONS}")


def validate_document_size(value):
    if value.size == 0:
        raise ValidationError("The uploaded file is empty.")
    limit = MAX_DOCUMENT_SIZE_MB * 1024 * 1024
    if value.size > limit:
        raise ValidationError(f"File too large. Max size is {MAX_DOCUMENT_SIZE_MB}MB.")
