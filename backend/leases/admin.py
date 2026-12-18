from django.contrib import admin

from notifications.models import Notification  # noqa: F401 (registered in notifications.admin)
from .models import Lease, Payment


class PaymentInline(admin.TabularInline):
    model = Payment
    extra = 0


@admin.register(Lease)
class LeaseAdmin(admin.ModelAdmin):
    list_display = (
        "property_ref",
        "tenant",
        "landlord",
        "start_date",
        "end_date",
        "monthly_rent",
        "status",
    )
    list_filter = ("status",)
    search_fields = ("property_ref__name", "tenant__email", "landlord__email")
    inlines = [PaymentInline]


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ("lease", "kind", "amount", "period", "status", "paid_at")
    list_filter = ("kind", "status")
    search_fields = ("reference", "lease__property_ref__name")



