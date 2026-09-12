from .models import Notification


def notify(user, title: str, message: str = "", notif_type: str = "info", action_url: str = "", metadata=None, dedupe_key: str = "") -> Notification:
    metadata = metadata or {}
    if dedupe_key:
        existing = Notification.objects.filter(user=user, metadata__dedupe_key=dedupe_key).first()
        if existing:
            return existing
    return Notification.objects.create(user=user, title=title, message=message, type=notif_type, action_url=action_url, metadata={**metadata, **({"dedupe_key": dedupe_key} if dedupe_key else {})})


def mark_all_read(user) -> int:
    return Notification.objects.filter(user=user, is_read=False).update(is_read=True)
