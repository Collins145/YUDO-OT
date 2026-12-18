from django.contrib import admin

from .models import Grievance


@admin.register(Grievance)
class GrievanceAdmin(admin.ModelAdmin):
    list_display = ("subject", "tenant", "category", "status", "created_at")
    list_filter = ("category", "status")
    search_fields = ("subject", "message", "tenant__email")
    ordering = ("-created_at",)
    list_editable = ("status",)
