from django.db import models


class Lease(models.Model):
    """Links a tenant to a property for a period of time."""

    STATUS_CHOICES = [
        ("draft", "Draft"),
        ("active", "Active"),
        ("ended", "Ended"),
        ("terminated", "Terminated"),
    ]

    property_ref = models.ForeignKey(
        "properties.Property", on_delete=models.CASCADE, related_name="leases"
    )
    tenant = models.ForeignKey(
        "accounts.User", on_delete=models.CASCADE, related_name="leases"
    )
    landlord = models.ForeignKey(
        "accounts.User", on_delete=models.CASCADE, related_name="leases_as_landlord"
    )
    booking = models.ForeignKey(
        "properties.BookingRequest",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="leases",
        help_text="Booking request this lease was created from, if any.",
    )
    start_date = models.DateField()
    end_date = models.DateField(null=True, blank=True)
    monthly_rent = models.PositiveIntegerField(default=0)  # KSh
    deposit_paid = models.PositiveIntegerField(default=0)  # KSh
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="draft")
    notes = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.property_ref} · {self.tenant} ({self.status})"


class Payment(models.Model):
    """A rent or deposit payment against a lease."""

    KIND_CHOICES = [
        ("rent", "Rent"),
        ("deposit", "Deposit"),
    ]
    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("paid", "Paid"),
        ("failed", "Failed"),
    ]

    lease = models.ForeignKey(Lease, on_delete=models.CASCADE, related_name="payments")
    kind = models.CharField(max_length=12, choices=KIND_CHOICES, default="rent")
    amount = models.PositiveIntegerField(default=0)  # KSh
    # The month this payment covers, e.g. "2026-01". Blank for deposits.
    period = models.CharField(max_length=7, blank=True, default="")
    status = models.CharField(max_length=12, choices=STATUS_CHOICES, default="pending")
    reference = models.CharField(max_length=100, blank=True, default="")
    paid_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    # M-Pesa STK push tracking
    method = models.CharField(max_length=16, default="manual")  # manual | mpesa
    mpesa_phone = models.CharField(max_length=16, blank=True, default="")
    mpesa_checkout_id = models.CharField(max_length=100, blank=True, default="")
    mpesa_receipt = models.CharField(max_length=100, blank=True, default="")
    mpesa_result_desc = models.CharField(max_length=200, blank=True, default="")

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.lease} · {self.kind} {self.amount} ({self.status})"
