from django.contrib.auth import get_user_model
from django.db import models as db_models
from django.db.models import Avg, Count
from django.utils import timezone
from rest_framework import status
from rest_framework.generics import ListAPIView
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from leases.models import Lease
from notifications.models import LandlordNotification, notify
from accounts.permissions import IsPlatformAdmin

from .models import BookingRequest, ListingReview, Property
from .serializers import (
    AdminPropertySerializer,
    BookingRequestSerializer,
    LandlordPropertySerializer,
    ListingReviewSerializer,
    PropertySerializer,
    PropertySubmissionSerializer,
)


class IsPropertyManager(IsAuthenticated):
    """Allow landlord, caretaker, and property-manager accounts."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role
            in ("landlord", "caretaker", "property_manager")
        )


def _notify_landlord(booking: BookingRequest) -> None:
    """Create an in-app notification for the owner of the booked property."""
    property_ref = booking.property_ref
    owner = getattr(property_ref, "owner", None)
    if owner is None:
        # No explicit owner: fall back to every landlord account so requests
        # are never silently dropped.
        User = get_user_model()
        landlords = User.objects.filter(role__in=("landlord", "property_manager"))
    else:
        landlords = [owner]

    tenant_name = booking.user.display_name if booking.user else booking.phone
    property_name = booking.property_name or "a listing"
    text = f"New booking request from {tenant_name} for {property_name}."
    for landlord in landlords:
        LandlordNotification.objects.create(
            landlord=landlord, kind="booking", text=text, channels="in_app"
        )


class PropertyListView(ListAPIView):
    """GET /api/properties/?county=&town=&locality=&type=&roomType=&maxRent=&q="""

    serializer_class = PropertySerializer

    def get_queryset(self):
        qs = Property.objects.filter(
            verification_status=Property.VerificationStatus.APPROVED
        )
        params = self.request.query_params



        county = params.get("county", "").strip()
        if county and county != "All Counties":
            qs = qs.filter(county__iexact=county)
        town = params.get("town", "").strip()
        if town and town != "All Towns":
            qs = qs.filter(town__iexact=town)
        locality = params.get("locality", "").strip()
        if locality:
            qs = qs.filter(locality__icontains=locality)
        prop_type = params.get("type", "").strip()
        if prop_type and prop_type != "All Types":
            qs = qs.filter(type__iexact=prop_type)
        room_type = params.get("roomType", "").strip()
        if room_type and room_type != "Any Rooms":
            qs = qs.filter(room_type__iexact=room_type)
        max_rent = params.get("maxRent", "").strip()
        if max_rent.isdigit():
            qs = qs.filter(price__lte=int(max_rent))
        q = params.get("q", "").strip()
        if q:
            from django.db.models import Q

            qs = qs.filter(
                Q(name__icontains=q)
                | Q(location__icontains=q)
                | Q(town__icontains=q)
                | Q(locality__icontains=q)
                | Q(county__icontains=q)
                | Q(description__icontains=q)
            )
        return qs

    def list(self, request, *args, **kwargs):
        response = super().list(request, *args, **kwargs)
        # Flag which listings the signed-in tenant has actually booked —
        # drives the "leave a review" button in the UI.
        if request.user.is_authenticated:
            verified_ids = set(
                BookingRequest.objects.filter(
                    user=request.user, status="approved"
                ).values_list("property_ref_id", flat=True)
            ) | set(
                Lease.objects.filter(tenant=request.user).values_list(
                    "property_ref_id", flat=True
                )
            )
            for item in response.data:
                item["is_verified_tenant"] = item["id"] in verified_ids
        else:
            for item in response.data:
                item["is_verified_tenant"] = False
        return response


class LandlordPropertiesView(APIView):
    """GET/POST /api/properties/mine/ — manage the signed-in owner's listings."""

    permission_classes = [IsPropertyManager]

    def get(self, request):
        properties = Property.objects.filter(owner=request.user).order_by(
            "-created_at"
        )
        return Response(LandlordPropertySerializer(properties, many=True).data)

    def post(self, request):
        serializer = PropertySubmissionSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        property_listing = serializer.save(
            owner=request.user,
            verification_status=Property.VerificationStatus.PENDING_REVIEW,
        )
        return Response(
            LandlordPropertySerializer(property_listing).data,
            status=status.HTTP_201_CREATED,
        )


class LandlordPropertyDetailView(APIView):
    """PATCH /api/properties/mine/<id>/ — update an owned listing."""

    permission_classes = [IsPropertyManager]

    def patch(self, request, property_id: int):
        try:
            property_listing = Property.objects.get(
                pk=property_id, owner=request.user
            )
        except Property.DoesNotExist:
            return Response(
                {"error": "Property listing not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        serializer = PropertySubmissionSerializer(
            property_listing, data=request.data, partial=True
        )
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(LandlordPropertySerializer(updated).data)


class AdminPropertyReviewListView(APIView):
    """GET /api/admin/properties/ — list listings for admin review."""

    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        status_filter = request.query_params.get(
            "status", Property.VerificationStatus.PENDING_REVIEW
        )
        valid_statuses = {
            *Property.VerificationStatus.values,
            "all",
        }
        if status_filter not in valid_statuses:
            return Response(
                {"error": "Invalid property review status."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        properties = Property.objects.select_related("owner").order_by(
            "-created_at"
        )
        if status_filter != "all":
            properties = properties.filter(verification_status=status_filter)
        return Response(AdminPropertySerializer(properties, many=True).data)


class AdminPropertyReviewDetailView(APIView):
    """PATCH /api/admin/properties/<id>/ — approve or return a listing."""

    permission_classes = [IsPlatformAdmin]

    def patch(self, request, property_id: int):
        try:
            property_listing = Property.objects.get(pk=property_id)
        except Property.DoesNotExist:
            return Response(
                {"error": "Property listing not found."},
                status=status.HTTP_404_NOT_FOUND,
            )

        new_status = request.data.get("verification_status")
        review_notes = str(request.data.get("review_notes") or "").strip()
        reviewable_statuses = {
            Property.VerificationStatus.APPROVED,
            Property.VerificationStatus.CHANGES_REQUESTED,
            Property.VerificationStatus.REJECTED,
        }
        if new_status not in reviewable_statuses:
            return Response(
                {"error": "Choose approved, changes requested, or rejected."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if (
            new_status
            in {
                Property.VerificationStatus.CHANGES_REQUESTED,
                Property.VerificationStatus.REJECTED,
            }
            and not review_notes
        ):
            return Response(
                {"error": "A reason is required for this decision."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        property_listing.verification_status = new_status
        property_listing.review_notes = review_notes
        property_listing.reviewed_by = request.user
        property_listing.reviewed_at = timezone.now()
        property_listing.save(
            update_fields=[
                "verification_status",
                "review_notes",
                "reviewed_by",
                "reviewed_at",
            ]
        )
        return Response(AdminPropertySerializer(property_listing).data)


class MyBookingsView(APIView):
    """GET /api/bookings/mine/ — the signed-in user's booking requests."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        bookings = BookingRequest.objects.filter(user=request.user).order_by("-created_at")
        return Response(
            [
                {
                    "id": b.id,
                    "property_name": b.property_name
                    or (b.property_ref.name if b.property_ref else ""),
                    "phone": b.phone,
                    "move_in_date": b.move_in_date,
                    "message": b.message,
                    "status": b.status,
                    "created_at": b.created_at.isoformat(),
                }
                for b in bookings
            ]
        )


class LandlordBookingsView(APIView):
    """GET /api/bookings/landlord/ — booking requests for the signed-in landlord."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        bookings = BookingRequest.objects.order_by("-created_at")
        my_properties = Property.objects.filter(owner=request.user)
        if my_properties.exists():
            bookings = bookings.filter(
                db_models.Q(property_ref__in=my_properties)
                | db_models.Q(property_ref__isnull=True)
            )
        return Response(
            [
                {
                    "id": b.id,
                    "name": (b.user.display_name if b.user else b.phone),
                    "property": b.property_name
                    or (b.property_ref.name if b.property_ref else "—"),
                    "phone": b.phone,
                    "move_in_date": b.move_in_date,
                    "message": b.message,
                    "status": b.status,
                    "created_at": b.created_at.isoformat(),
                }
                for b in bookings[:100]
            ]
        )


class LandlordBookingDecisionView(APIView):
    """PATCH /api/bookings/landlord/<id>/ — approve or reject a booking.

    The booking's property must be owned by the caller (superusers may act on
    any booking). The tenant is notified of the decision.
    """

    permission_classes = [IsAuthenticated]

    def patch(self, request, booking_id: int):
        try:
            booking = BookingRequest.objects.select_related("property_ref", "user").get(
                pk=booking_id
            )
        except BookingRequest.DoesNotExist:
            return Response(
                {"error": "Booking request not found."}, status=status.HTTP_404_NOT_FOUND
            )

        decision = str(request.data.get("status") or "").strip()
        if decision not in ("approved", "rejected", "viewing", "pending"):
            return Response(
                {"error": "Status must be approved, rejected, viewing or pending."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        property_ref = booking.property_ref
        if property_ref is None and booking.property_name:
            property_ref = (
                Property.objects.filter(name__iexact=booking.property_name)
                .order_by("owner__isnull=True")
                .first()
            )
        allowed = request.user.is_superuser or (
            property_ref is not None and property_ref.owner == request.user
        )
        if not allowed:
            return Response(
                {"error": "This booking does not belong to one of your listings."},
                status=status.HTTP_403_FORBIDDEN,
            )

        if booking.status == decision:
            return Response({"detail": f"Already {decision}.", "status": booking.status})

        booking.status = decision
        booking.save(update_fields=["status"])

        property_name = (
            property_ref.name if property_ref else (booking.property_name or "your booking")
        )
        if booking.user:
            text = {
                "approved": f"Good news! Your booking for {property_name} has been approved.",
                "rejected": f"Your booking for {property_name} was not approved this time.",
                "viewing": f"A viewing has been scheduled for your booking at {property_name}.",
                "pending": f"Your booking for {property_name} is pending review again.",
            }[decision]
            notify(booking.user, kind="booking", text=text)
        if decision == "approved" and property_ref is not None:
            pass  # landlord performed the action; no self-notification needed
        return Response({"id": booking.id, "status": booking.status})


class BookingRequestView(APIView):
    """POST /api/bookings/ — submit a booking request (requires sign-in)."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        property_id = request.data.get("propertyId")
        if not property_id:
            return Response(
                {"error": "A property listing is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            property_ref = Property.objects.get(pk=property_id)
        except (Property.DoesNotExist, TypeError, ValueError):
            return Response(
                {"error": "Property listing not found."},
                status=status.HTTP_404_NOT_FOUND,
            )
        if (
            property_ref.verification_status
            != Property.VerificationStatus.APPROVED
            or not property_ref.available
        ):
            return Response(
                {"error": "This property is not currently available to book."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        data = {
            "phone": request.data.get("phone", ""),
            "move_in_date": request.data.get("moveInDate", ""),
            "message": request.data.get("message", ""),
        }
        if not data["phone"]:
            return Response({"error": "Phone number is required."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = BookingRequestSerializer(
            data=data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        booking = serializer.save(property_ref=property_ref)
        _notify_landlord(booking)
        return Response(BookingRequestSerializer(booking).data, status=status.HTTP_201_CREATED)
class PropertyReviewListView(APIView):
    """GET /api/properties/<id>/reviews/ — verified tenant reviews."""

    permission_classes = []

    def get(self, request, property_id: int):
        reviews = (
            ListingReview.objects.filter(property_ref_id=property_id)
            .select_related("tenant")
        )
        return Response(
            [
                {
                    "id": r.id,
                    "tenant_name": r.tenant.display_name,
                    "rating": r.rating,
                    "comment": r.comment,
                    "created_at": r.created_at.isoformat(),
                }
                for r in reviews
            ]
        )


class PropertyReviewCreateView(APIView):
    """POST /api/properties/<id>/reviews/ — leave a review.

    Only tenants with an APPROVED booking (or an active lease) on this exact
    property may review it — landlords cannot inflate their own ratings.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request, property_id: int):
        try:
            property_ref = Property.objects.get(pk=property_id)
        except Property.DoesNotExist:
            return Response({"error": "Property not found."}, status=status.HTTP_404_NOT_FOUND)

        verified = (
            BookingRequest.objects.filter(
                user=request.user, property_ref=property_ref, status="approved"
            ).exists()
            or Lease.objects.filter(
                tenant=request.user, property_ref=property_ref
            ).exists()
        )
        if not verified:
            return Response(
                {"error": "Only tenants who have booked this property can review it."},
                status=status.HTTP_403_FORBIDDEN,
            )

        try:
            rating = int(request.data.get("rating"))
        except (TypeError, ValueError):
            return Response({"error": "Rating must be 1–5."}, status=status.HTTP_400_BAD_REQUEST)
        if not 1 <= rating <= 5:
            return Response({"error": "Rating must be 1–5."}, status=status.HTTP_400_BAD_REQUEST)

        review, created = ListingReview.objects.update_or_create(
            property_ref=property_ref,
            tenant=request.user,
            defaults={"rating": rating, "comment": str(request.data.get("comment") or "")[:2000]},
        )

        # Recompute the property's aggregate rating from verified reviews only.
        agg = ListingReview.objects.filter(property_ref=property_ref).aggregate(
            avg=Avg("rating"), count=Count("id")
        )
        property_ref.rating = round(agg["avg"] or 0, 1)
        property_ref.reviews = agg["count"] or 0
        property_ref.save(update_fields=["rating", "reviews"])

        return Response(
            ListingReviewSerializer(review).data,
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )
