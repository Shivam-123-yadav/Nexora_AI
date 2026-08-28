from django.contrib import admin

from .models import BillingTransaction, Plan


@admin.register(Plan)
class PlanAdmin(admin.ModelAdmin):
    list_display = ["id", "name", "price_display", "credit_allowance", "highlighted"]


@admin.register(BillingTransaction)
class BillingTransactionAdmin(admin.ModelAdmin):
    list_display = ["user", "description", "credits", "created_at"]
    search_fields = ["user__email", "description"]
