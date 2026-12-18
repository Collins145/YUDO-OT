from django.contrib import admin

from .models import BookingRequest, ListingReview, Property


@admin.register(Property)
class PropertyAdmin(admin.ModelAdmin):
    list_display = (
        "name",
        "location",
        "type",
        "beds",
        "baths",
        "price",
        "available",
        "verification_status",
        "owner",
        "reviewed_at",
    )
    list_filter = ("verification_status", "type", "available", "county")
    search_fields = ("name", "location", "town", "locality")
    ordering = ("-created_at",)
    readonly_fields = ("reviewed_at", "reviewed_by")


@admin.register(ListingReview)
class ListingReviewAdmin(admin.ModelAdmin):
    list_display = ("property_ref", "tenant", "rating", "created_at")
    search_fields = ("property_ref__name", "tenant__email")


@admin.register(BookingRequest)
class BookingRequestAdmin(admin.ModelAdmin):
    list_display = (
        "property_name",
        "user",
        "phone",
        "move_in_date",
        "status",
        "created_at",
    )
    list_filter = ("status",)
    search_fields = ("property_name", "phone", "message")
    ordering = ("-created_at",)
    list_editable = ("status",)
