from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APITestCase


class DistinctPlatformAdminPasswordTests(APITestCase):
    admin_password = "Admin-Secret-4242"
    manager_password = "Manager-Secret-9292"

    def setUp(self):
        self.User = get_user_model()
        self.admin = self.User.objects.create_superuser(
            username="platform-admin",
            email="admin@example.test",
            password=self.admin_password,
        )

    def register(self, role, email, password):
        return self.client.post(
            reverse("auth-register"),
            {
                "username": email,
                "email": email,
                "first_name": "Test",
                "password": password,
                "role": role,
            },
            format="json",
        )

    def test_registration_rejects_superuser_password_for_property_roles(self):
        roles = ("landlord", "caretaker", "property_manager")
        for index, role in enumerate(roles):
            with self.subTest(role=role):
                response = self.register(
                    role,
                    f"{role}-{index}@example.test",
                    self.admin_password,
                )
                self.assertEqual(
                    response.status_code, status.HTTP_400_BAD_REQUEST
                )
                self.assertIn("password", response.data)

    def test_registration_accepts_distinct_property_password(self):
        response = self.register(
            "landlord",
            "landlord@example.test",
            self.manager_password,
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)

    def test_superuser_cannot_change_to_existing_property_team_password(self):
        self.User.objects.create_user(
            username="property-manager",
            email="manager@example.test",
            password=self.manager_password,
            role="property_manager",
        )

        with self.assertRaises(ValidationError):
            validate_password(self.manager_password, self.admin)

    def test_login_blocks_existing_property_account_with_reused_password(self):
        self.User.objects.create_user(
            username="legacy-landlord",
            email="legacy-landlord@example.test",
            password=self.admin_password,
            role="landlord",
        )

        response = self.client.post(
            reverse("auth-login"),
            {
                "email": "legacy-landlord@example.test",
                "password": self.admin_password,
            },
            format="json",
        )

        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertIn("differ", response.data["error"])

    def test_tenant_password_is_not_subject_to_property_role_rule(self):
        response = self.register(
            "tenant",
            "tenant@example.test",
            self.admin_password,
        )

        self.assertEqual(response.status_code, status.HTTP_201_CREATED)


class AdminLoginEndpointTests(APITestCase):
    """POST /api/auth/admin/login/ signs in superusers only."""

    def setUp(self):
        self.User = get_user_model()
        self.admin = self.User.objects.create_superuser(
            username="console-admin",
            email="console-admin@example.test",
            password="Console-Secret-1111",
        )
        self.tenant = self.User.objects.create_user(
            username="plain-tenant",
            email="tenant@example.test",
            password="Tenant-Secret-2222",
            role="tenant",
        )
        self.url = reverse("auth-admin-login")

    def test_superuser_receives_tokens(self):
        response = self.client.post(
            self.url,
            {"email": "console-admin@example.test", "password": "Console-Secret-1111"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertIn("access", response.data)
        self.assertIn("refresh", response.data)
        self.assertTrue(response.data["user"]["is_superuser"])

    def test_non_superuser_is_rejected(self):
        response = self.client.post(
            self.url,
            {"email": "tenant@example.test", "password": "Tenant-Secret-2222"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertNotIn("access", response.data)

    def test_wrong_password_is_rejected(self):
        response = self.client.post(
            self.url,
            {"email": "console-admin@example.test", "password": "not-the-password"},
            format="json",
        )
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
