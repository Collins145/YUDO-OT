from django.contrib.auth import get_user_model
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase

from .models import Property


class PropertyReviewFlowTests(APITestCase):
    def setUp(self):
        User = get_user_model()
        self.tenant = User.objects.create_user(
            username="tenant-test",
            email="tenant@example.test",
            password="test-password",
            role="tenant",
        )
        self.landlord = User.objects.create_user(
            username="landlord-test",
            email="landlord@example.test",
            password="test-password",
            role="landlord",
        )
        self.admin = User.objects.create_superuser(
            username="admin-test",
            email="admin@example.test",
            password="test-password",
        )

    def make_property(self, **overrides):
        values = {
            "name": "Verified Apartment",
            "location": "Westlands, Nairobi",
            "county": "Nairobi City County",
            "town": "Nairobi",
            "locality": "Westlands",
            "price": 50000,
        }
        values.update(overrides)
        return Property.objects.create(**values)

    def test_tenants_only_see_approved_listings(self):
        approved = self.make_property(
            verification_status=Property.VerificationStatus.APPROVED
        )
        self.make_property(
            name="Unreviewed Apartment",
            verification_status=Property.VerificationStatus.PENDING_REVIEW,
        )

        response = self.client.get(reverse("properties-list"))

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual([item["id"] for item in response.data], [approved.id])

    def test_landlord_submission_is_owned_and_pending_review(self):
        self.client.force_authenticate(user=self.landlord)
        response = self.client.post(
            reverse("properties-mine"),
            {
                "name": "New Tenant Home",
                "location": "Kilimani, Nairobi",
                "county": "Nairobi City County",
                "town": "Nairobi",
                "locality": "Kilimani",
                "type": "Apartment",
                "room_type": "2 Bedrooms",
                "beds": 2,
                "baths": 1,
                "price": 42000,
                "description": "Two-bedroom home near transit.",
                "amenities": ["Parking", "Water"],
                "available": True,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        listing = Property.objects.get(pk=response.data["id"])
        self.assertEqual(listing.owner, self.landlord)
        self.assertEqual(
            listing.verification_status,
            Property.VerificationStatus.PENDING_REVIEW,
        )
        self.assertNotIn("owner", response.data)

    def test_owner_only_updates_their_listings_and_edits_require_review(self):
        owned_listing = self.make_property(
            owner=self.landlord,
            verification_status=Property.VerificationStatus.APPROVED,
            review_notes="Previously approved.",
        )
        other_listing = self.make_property(
            name="Another Owner's Listing",
            owner=self.admin,
            verification_status=Property.VerificationStatus.APPROVED,
        )
        self.client.force_authenticate(user=self.landlord)

        forbidden_response = self.client.patch(
            reverse("properties-mine-detail", args=[other_listing.id]),
            {"price": 48000},
            format="json",
        )
        self.assertEqual(
            forbidden_response.status_code, status.HTTP_404_NOT_FOUND
        )

        response = self.client.patch(
            reverse("properties-mine-detail", args=[owned_listing.id]),
            {"price": 48000},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        owned_listing.refresh_from_db()
        self.assertEqual(owned_listing.price, 48000)
        self.assertEqual(
            owned_listing.verification_status,
            Property.VerificationStatus.PENDING_REVIEW,
        )
        self.assertEqual(owned_listing.review_notes, "")

    def test_tenant_cannot_submit_or_review_listings(self):
        self.client.force_authenticate(user=self.tenant)

        submit_response = self.client.post(
            reverse("properties-mine"),
            {"name": "Unauthorized", "location": "Nairobi", "price": 1000},
            format="json",
        )
        review_response = self.client.get(reverse("admin-properties-review"))

        self.assertEqual(submit_response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertEqual(review_response.status_code, status.HTTP_403_FORBIDDEN)

    def test_admin_approval_publishes_listing(self):
        listing = self.make_property(
            owner=self.landlord,
            verification_status=Property.VerificationStatus.PENDING_REVIEW,
        )
        self.client.force_authenticate(user=self.admin)

        response = self.client.patch(
            reverse("admin-properties-review-detail", args=[listing.id]),
            {"verification_status": "approved", "review_notes": ""},
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_200_OK)
        listing.refresh_from_db()
        self.assertEqual(
            listing.verification_status,
            Property.VerificationStatus.APPROVED,
        )
        self.assertEqual(listing.reviewed_by, self.admin)

        public_response = self.client.get(reverse("properties-list"))
        self.assertIn(listing.id, [item["id"] for item in public_response.data])

    def test_rejection_requires_a_note_and_unverified_listing_cannot_be_booked(self):
        listing = self.make_property(
            owner=self.landlord,
            verification_status=Property.VerificationStatus.PENDING_REVIEW,
        )
        self.client.force_authenticate(user=self.admin)
        review_response = self.client.patch(
            reverse("admin-properties-review-detail", args=[listing.id]),
            {"verification_status": "rejected", "review_notes": ""},
            format="json",
        )
        self.assertEqual(
            review_response.status_code, status.HTTP_400_BAD_REQUEST
        )

        self.client.force_authenticate(user=self.tenant)
        booking_response = self.client.post(
            reverse("bookings-create"),
            {
                "propertyId": listing.id,
                "phone": "+254700000000",
                "moveInDate": "2027-01-15",
            },
            format="json",
        )
        self.assertEqual(
            booking_response.status_code, status.HTTP_400_BAD_REQUEST
        )

        listing.verification_status = Property.VerificationStatus.APPROVED
        listing.available = False
        listing.save(update_fields=["verification_status", "available"])
        unavailable_booking_response = self.client.post(
            reverse("bookings-create"),
            {
                "propertyId": listing.id,
                "phone": "+254700000000",
                "moveInDate": "2027-01-15",
            },
            format="json",
        )
        self.assertEqual(
            unavailable_booking_response.status_code,
            status.HTTP_400_BAD_REQUEST,
        )
