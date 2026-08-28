from django.contrib import admin

from .models import Document


@admin.register(Document)
class DocumentAdmin(admin.ModelAdmin):
    list_display = ["name", "user", "type", "status", "uploaded_at"]
    list_filter = ["type", "status"]
    search_fields = ["name"]
