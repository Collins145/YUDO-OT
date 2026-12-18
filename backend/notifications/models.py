from django.db import models


class Notification(models.Model):
    """A notification for any user (tenant, landlord, caretaker, manager)."""

    KIND_CHOICES = [
        ("payment", "Payment"),
        ("booking", "Booking"),
        ("maintenance", "Maintenance"),
        ("tenant", "Tenant"),
        ("lease", "Lease"),
        ("system", "System"),
    ]
    CHANNEL_CHOICES = [
        ("in_app", "In app"),
        ("in_app+email", "In app + email"),
        ("email", "Email"),
        ("sms", "SMS"),
    ]

    recipient = models.ForeignKey(
        "accounts.User",
        on_delete=models.CASCADE,
        related_name="notifications",
    )
    kind = models.CharField(max_length=20, choices=KIND_CHOICES, default="system")
    text = models.TextField()
    channels = models.CharField(max_length=20, choices=CHANNEL_CHOICES, default="in_app")
    unread = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.kind}: {self.text[:50]}"


class LandlordNotification(models.Model):
    """Legacy landlord-facing notification (kept for compatibility)."""

    KIND_CHOICES = [
        ("payment", "Payment"),
        ("booking", "Booking"),
        ("maintenance", "Maintenance"),
        ("tenant", "Tenant"),
        ("system", "System"),
    ]
    CHANNEL_CHOICES = [
        ("in_app", "In app"),
        ("in_app+email", "In app + email"),
        ("email", "Email"),
        ("sms", "SMS"),
    ]

    landlord = models.ForeignKey(
        "accounts.User",
        on_delete=models.CASCADE,
        related_name="landlord_notifications",
    )
    kind = models.CharField(max_length=20, choices=KIND_CHOICES, default="system")
    text = models.TextField()
    channels = models.CharField(max_length=20, choices=CHANNEL_CHOICES, default="in_app")
    unread = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.kind}: {self.text[:50]}"


def notify(recipient, kind: str, text: str, channels: str = "in_app") -> None:
    """Create a notification for any user."""
    Notification.objects.create(recipient=recipient, kind=kind, text=text, channels=channels)
