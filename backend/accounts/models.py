from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    """Custom user: keeps default fields and adds a role."""

    ROLES = (
        ("tenant", "Tenant"),
        ("landlord", "Landlord"),
        ("caretaker", "Caretaker"),
        ("property_manager", "Property Manager"),
    )
    role = models.CharField(max_length=32, choices=ROLES, default="tenant")

    @property
    def display_name(self):
        return self.get_full_name() or self.username
