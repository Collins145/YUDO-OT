from django.urls import path

from .views import (
    AdminPropertyReviewDetailView,
    AdminPropertyReviewListView,
    BookingRequestView,
    LandlordPropertiesView,
    LandlordPropertyDetailView,
    LandlordBookingsView,
    LandlordBookingDecisionView,
    MyBookingsView,
    PropertyListView,
    PropertyReviewCreateView,
    PropertyReviewListView,
)

urlpatterns = [
    path("properties/", PropertyListView.as_view(), name="properties-list"),
    path("properties/mine/", LandlordPropertiesView.as_view(), name="properties-mine"),
    path(
        "properties/mine/<int:property_id>/",
        LandlordPropertyDetailView.as_view(),
        name="properties-mine-detail",
    ),
    path(
        "admin/properties/",
        AdminPropertyReviewListView.as_view(),
        name="admin-properties-review",
    ),
    path(
        "admin/properties/<int:property_id>/",
        AdminPropertyReviewDetailView.as_view(),
        name="admin-properties-review-detail",
    ),
    path(
        "properties/<int:property_id>/reviews/",
        PropertyReviewListView.as_view(),
        name="property-reviews",
    ),
    path(
        "properties/<int:property_id>/reviews/create/",
        PropertyReviewCreateView.as_view(),
        name="property-reviews-create",
    ),
    path("bookings/", BookingRequestView.as_view(), name="bookings-create"),
    path("bookings/mine/", MyBookingsView.as_view(), name="bookings-mine"),
    path("bookings/landlord/", LandlordBookingsView.as_view(), name="bookings-landlord"),
    path(
        "bookings/landlord/<int:booking_id>/",
        LandlordBookingDecisionView.as_view(),
        name="booking-decision",
    ),
]
