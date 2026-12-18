from django.contrib import admin

from .models import LandlordNotification, Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display = ("recipient", "kind", "text", "unread", "created_at")
    list_filter = ("kind", "unread")
    search_fields = ("text", "recipient__email")
    list_editable = ("unread",)


@admin.register(LandlordNotification)
class LandlordNotificationAdmin(admin.ModelAdmin):
    list_display = ("landlord", "kind", "text", "unread", "created_at")
    list_filter = ("kind", "unread")
    search_fields = ("text", "landlord__email")
    ordering = ("-created_at",)
    list_editable = ("unread",)
