from django.db import models


class MaintenanceSetting(models.Model):
    enabled = models.BooleanField(default=False)
    message = models.CharField(max_length=500, default="Nexora is temporarily under maintenance.")
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "admin_maintenance_settings"

    @classmethod
    def current(cls):
        setting, _ = cls.objects.get_or_create(pk=1)
        return setting