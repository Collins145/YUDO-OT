from django.urls import path

from .views import (
    BookingApprovalLeaseView,
    LandlordLeaseListView,
    LeaseDetailView,
    LeaseMpesaPayView,
    LeaseMpesaStatusView,
    LeasePaymentCreateView,
    LeasePaymentListView,
    MpesaCallbackView,
    TenantLeaseListView,
)

urlpatterns = [
    path("leases/mine/", TenantLeaseListView.as_view(), name="leases-mine"),
    path("leases/landlord/", LandlordLeaseListView.as_view(), name="leases-landlord"),
    path("leases/<int:lease_id>/", LeaseDetailView.as_view(), name="lease-detail"),
    path(
        "leases/<int:lease_id>/payments/",
        LeasePaymentCreateView.as_view(),
        name="lease-payment-create",
    ),
    path(
        "leases/<int:lease_id>/payments/list/",
        LeasePaymentListView.as_view(),
        name="lease-payment-list",
    ),
    path(
        "leases/<int:lease_id>/mpesa/pay/",
        LeaseMpesaPayView.as_view(),
        name="lease-mpesa-pay",
    ),
    path(
        "leases/payments/<int:payment_id>/status/",
        LeaseMpesaStatusView.as_view(),
        name="lease-mpesa-status",
    ),
    path(
        "leases/mpesa/callback/",
        MpesaCallbackView.as_view(),
        name="lease-mpesa-callback",
    ),
    path(
        "bookings/<int:booking_id>/create-lease/",
        BookingApprovalLeaseView.as_view(),
        name="booking-create-lease",
    ),
]
