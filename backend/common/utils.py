import math
import uuid


def human_readable_size(num_bytes: int) -> str:
    """Convert a byte count into a human readable string, e.g. '2.4 MB'."""
    if num_bytes <= 0:
        return "0 B"
    units = ["B", "KB", "MB", "GB", "TB"]
    exponent = min(int(math.log(num_bytes, 1024)), len(units) - 1)
    value = num_bytes / (1024**exponent)
    return f"{value:.1f} {units[exponent]}" if exponent else f"{int(value)} {units[exponent]}"


def new_uuid() -> str:
    return str(uuid.uuid4())


def truncate(text: str, length: int = 80) -> str:
    text = (text or "").strip()
    return text if len(text) <= length else text[: length - 1].rstrip() + "…"
