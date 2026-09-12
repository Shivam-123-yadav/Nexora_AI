import random
import hashlib
import uuid

from django.contrib.auth.models import AbstractBaseUser, PermissionsMixin
from django.db import models
from django.utils import timezone

from common.constants import DEFAULT_PLAN_CREDITS, PLAN_CHOICES, PLAN_FREE

from .managers import UserManager

AVATAR_COLORS = ["nova", "signal", "ember", "violet", "azure", "amber"]


class User(AbstractBaseUser, PermissionsMixin):
    """
    Custom user model, authenticated by email instead of username.

    `plan`, `credits`, `credit_limit` and `avatar_color` map 1:1 onto the
    frontend's `User` type (frontend/src/types/index.ts) so the /auth/me
    and /auth/login responses can be serialized without translation.
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    email = models.EmailField(unique=True, db_index=True)
    name = models.CharField(max_length=150)

    plan = models.CharField(max_length=20, choices=PLAN_CHOICES, default=PLAN_FREE)
    credits = models.PositiveIntegerField(default=DEFAULT_PLAN_CREDITS[PLAN_FREE])
    credit_limit = models.PositiveIntegerField(default=DEFAULT_PLAN_CREDITS[PLAN_FREE])
    credit_period_started_at = models.DateTimeField(default=timezone.now)
    free_plan_claimed = models.BooleanField(default=True)
    avatar_color = models.CharField(max_length=20, default="nova")
    preferences = models.JSONField(default=dict, blank=True)

    is_active = models.BooleanField(default=True)
    is_staff = models.BooleanField(default=False)
    date_joined = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    objects = UserManager()

    USERNAME_FIELD = "email"
    REQUIRED_FIELDS = ["name"]

    class Meta:
        db_table = "users"
        ordering = ["-date_joined"]

    def __str__(self):
        return self.email

    def save(self, *args, **kwargs):
        if not self.avatar_color:
            self.avatar_color = random.choice(AVATAR_COLORS)
        super().save(*args, **kwargs)


class APIKey(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    user = models.ForeignKey(User, on_delete=models.CASCADE, related_name="api_keys")
    name = models.CharField(max_length=100, default="Nexora API key")
    prefix = models.CharField(max_length=16)
    key_hash = models.CharField(max_length=64, unique=True)
    created_at = models.DateTimeField(auto_now_add=True)
    revoked_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "user_api_keys"
        ordering = ["-created_at"]

    @staticmethod
    def hash_key(value: str) -> str:
        return hashlib.sha256(value.encode()).hexdigest()
