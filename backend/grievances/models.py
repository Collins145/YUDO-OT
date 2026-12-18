from django.db import models


class Grievance(models.Model):
    """A grievance/complaint raised by a tenant for the landlord/manager."""

    STATUS_CHOICES = [
        ("submitted", "Submitted"),
        ("in_review", "In review"),
        ("resolved", "Resolved"),
    ]

    CATEGORY_CHOICES = [
        ("maintenance", "Maintenance"),
        ("water", "Water"),
        ("electricity", "Electricity"),
        ("security", "Security"),
        ("noise", "Noise"),
        ("other", "Other"),
    ]

    tenant = models.ForeignKey(
        "accounts.User", on_delete=models.CASCADE, related_name="grievances"
    )
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default="other")
    subject = models.CharField(max_length=200)
    message = models.TextField()
    status = models.CharField(max_length=16, choices=STATUS_CHOICES, default="submitted")
    response = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.subject} ({self.status})"
