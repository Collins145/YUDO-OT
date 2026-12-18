from django.db import models


class Property(models.Model):
    """A rental listing shown in the search results."""

    class VerificationStatus(models.TextChoices):
        PENDING_REVIEW = "pending_review", "Pending review"
        APPROVED = "approved", "Approved"
        CHANGES_REQUESTED = "changes_requested", "Changes requested"
        REJECTED = "rejected", "Rejected"

    TYPE_CHOICES = [
        ("Apartment", "Apartment"),
        ("House", "House"),
        ("Studio", "Studio"),
        ("Penthouse", "Penthouse"),
        ("Loft", "Loft"),
        ("Single Room", "Single Room"),
        ("Bedsitter", "Bedsitter"),
    ]

    name = models.CharField(max_length=200)
    location = models.CharField(max_length=200)
    county = models.CharField(max_length=120, blank=True, default="")
    town = models.CharField(max_length=120, blank=True, default="")
    locality = models.CharField(max_length=120, blank=True, default="")
    type = models.CharField(max_length=60, choices=TYPE_CHOICES, default="Apartment")
    room_type = models.CharField(max_length=60, blank=True, default="")
    beds = models.PositiveIntegerField(default=0)
    baths = models.PositiveIntegerField(default=0)
    area = models.PositiveIntegerField(default=0)  # sq ft
    price = models.PositiveIntegerField(default=0)  # monthly rent KSh
    deposit = models.PositiveIntegerField(default=0)
    rating = models.DecimalField(max_digits=3, decimal_places=1, default=0)
    reviews = models.PositiveIntegerField(default=0)
    img = models.URLField(blank=True, default="")
    image = models.ImageField(
        upload_to="properties/",
        blank=True,
        null=True,
        help_text="Uploaded photo (served locally). Overrides img when present.",
    )
    description = models.TextField(blank=True, default="")
    amenities = models.JSONField(default=list, blank=True)
    available = models.BooleanField(default=True)
    verification_status = models.CharField(
        max_length=24,
        choices=VerificationStatus.choices,
        default=VerificationStatus.PENDING_REVIEW,
        db_index=True,
    )
    review_notes = models.TextField(blank=True, default="")
    reviewed_at = models.DateTimeField(null=True, blank=True)
    owner = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="properties",
        help_text="Landlord / property manager who owns this listing.",
    )
    reviewed_by = models.ForeignKey(
        "accounts.User",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="reviewed_properties",
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "properties"
        ordering = ["-created_at"]

    def __str__(self):
        return self.name


class BookingRequest(models.Model):
    """A booking request submitted by a signed-in user."""

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("viewing", "Viewing"),
        ("approved", "Approved"),
        ("rejected", "Rejected"),
    ]

    property_ref = models.ForeignKey(
        Property, on_delete=models.CASCADE, related_name="booking_requests", null=True, blank=True
    )
    property_name = models.CharField(max_length=200, blank=True, default="")
    user = models.ForeignKey(
        "accounts.User", on_delete=models.SET_NULL, null=True, blank=True, related_name="bookings"
    )
    phone = models.CharField(max_length=32)
    move_in_date = models.CharField(max_length=40, blank=True, default="")
    message = models.TextField(blank=True, default="")
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="pending")
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.property_name} · {self.phone}"


class ListingReview(models.Model):
    """A review left by a tenant with an approved booking on the property."""

    property_ref = models.ForeignKey(
        Property, on_delete=models.CASCADE, related_name="listing_reviews"
    )
    tenant = models.ForeignKey(
        "accounts.User", on_delete=models.CASCADE, related_name="listing_reviews"
    )
    rating = models.PositiveSmallIntegerField()  # 1–5
    comment = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]
        unique_together = [("property_ref", "tenant")]

    def __str__(self):
        return f"{self.property_ref} · {self.tenant} · {self.rating}★"
