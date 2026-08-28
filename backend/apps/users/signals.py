import logging

from django.db.models.signals import post_save
from django.dispatch import receiver

from .models import User

logger = logging.getLogger(__name__)


@receiver(post_save, sender=User)
def on_user_created(sender, instance: User, created, **kwargs):
    if not created:
        return
    # Avoid circular imports: notifications app imports nothing from users.
    from apps.notifications.services import notify

    logger.info("New user registered: %s", instance.email)
    notify(
        user=instance,
        title="Welcome to Nexora AI 👋",
        message="Your workspace is ready. Start a chat or explore the agents.",
        notif_type="success",
    )
