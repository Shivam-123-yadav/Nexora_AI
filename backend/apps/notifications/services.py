from .models import Notification


def notify(user, title: str, message: str = "", notif_type: str = "info") -> Notification:
    return Notification.objects.create(user=user, title=title, message=message, type=notif_type)


def mark_all_read(user) -> int:
    return Notification.objects.filter(user=user, is_read=False).update(is_read=True)
