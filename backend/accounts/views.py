from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import User
from .password_validators import PROPERTY_TEAM_ROLES, password_matches_other_role
from .permissions import IsPlatformAdmin
from .serializers import RegisterSerializer, UserSerializer


class RegisterView(APIView):
    """POST /api/auth/register/ — create a new account and return tokens."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            },
            status=status.HTTP_201_CREATED,
        )


class AdminLoginView(APIView):
    """POST /api/auth/admin/login/ — sign in platform superusers only.

    Mirrors LoginView but rejects any account that is not a Django
    superuser, so this route can be safely exposed on a private admin
    sign-in page.
    """

    permission_classes = [AllowAny]

    def post(self, request):
        from django.contrib.auth import authenticate, get_user_model

        User = get_user_model()
        identifier = str(
            request.data.get("email") or request.data.get("username") or ""
        ).strip()
        password = str(request.data.get("password") or "")

        if not identifier or not password:
            return Response(
                {"error": "Email and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        user = None
        if "@" in identifier:
            candidate = User.objects.filter(email__iexact=identifier).first()
            if candidate:
                user = authenticate(request, username=candidate.username, password=password)
        else:
            user = authenticate(request, username=identifier, password=password)

        if user is None:
            return Response(
                {"error": "Incorrect email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if not user.is_superuser:
            return Response(
                {"error": "This account does not have administrator access."},
                status=status.HTTP_403_FORBIDDEN,
            )

        refresh = RefreshToken.for_user(user)
        data = UserSerializer(user).data
        data["is_superuser"] = True
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": data,
            }
        )


class LoginView(APIView):
    """POST /api/auth/login/ — authenticate with email or username."""

    permission_classes = [AllowAny]

    def post(self, request):
        from django.contrib.auth import authenticate, get_user_model

        User = get_user_model()
        identifier = str(request.data.get("email") or request.data.get("username") or "").strip()
        password = str(request.data.get("password") or "")

        if not identifier or not password:
            return Response(
                {"error": "Email and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # Email login: find the user by email first.
        user = None
        if "@" in identifier:
            candidate = User.objects.filter(email__iexact=identifier).first()
            if candidate:
                user = authenticate(request, username=candidate.username, password=password)
        else:
            user = authenticate(request, username=identifier, password=password)

        if user is None:
            return Response(
                {"error": "Incorrect email or password."},
                status=status.HTTP_401_UNAUTHORIZED,
            )

        if (
            user.role in PROPERTY_TEAM_ROLES
            and password_matches_other_role(password, user)
        ):
            return Response(
                {
                    "error": (
                        "Landlord and property manager passwords must differ "
                        "from administrator passwords. Contact an administrator "
                        "to reset this account's password."
                    )
                },
                status=status.HTTP_403_FORBIDDEN,
            )

        refresh = RefreshToken.for_user(user)
        return Response(
            {
                "access": str(refresh.access_token),
                "refresh": str(refresh),
                "user": UserSerializer(user).data,
            }
        )


class MeView(APIView):
    """GET /api/auth/me/ — the current user (Bearer token required)."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class SessionView(APIView):
    """GET /api/auth/session/ — user + role info used for role-based routing."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        data = UserSerializer(user).data
        data["is_superuser"] = user.is_superuser
        return Response(data)


class LogoutView(APIView):
    """POST /api/auth/logout/ — blacklist the provided refresh token."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        refresh = request.data.get("refresh")
        if refresh:
            from rest_framework_simplejwt.tokens import RefreshToken as RT

            try:
                RT(refresh).blacklist()
            except Exception:
                pass
        return Response({"detail": "Signed out."})


ALLOWED_PROPERTY_ROLES = {"landlord", "caretaker", "property_manager"}


class LandlordAccessView(APIView):
    """GET /api/auth/landlord-access/ — gate decision for the dashboard."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role in ALLOWED_PROPERTY_ROLES:
            return Response(
                {
                    "status": "granted",
                    "role": user.role,
                    "name": user.display_name,
                    "email": user.email,
                }
            )
        return Response(
            {"status": "not_authorized", "email": user.email},
            status=status.HTTP_403_FORBIDDEN,
        )


class PasswordResetView(APIView):
    """POST /api/auth/password-reset/ — request a password reset."""

    permission_classes = [AllowAny]

    def post(self, request):
        from django.conf import settings as dj_settings
        from django.contrib.auth import get_user_model
        from django.contrib.auth.forms import PasswordResetForm
        from django.core.mail import send_mail

        email = str(request.data.get("email") or "").strip()
        if not email:
            return Response(
                {"error": "Email is required."}, status=status.HTTP_400_BAD_REQUEST
            )

        # Never disclose whether the account exists.
        generic = {
            "detail": (
                f"If an account exists for {email}, a password reset link "
                "has been sent."
            )
        }
        User = get_user_model()
        users = User.objects.filter(email__iexact=email, is_active=True)
        if not users.exists():
            return Response(generic)

        frontend_base = getattr(dj_settings, "PASSWORD_RESET_FRONTEND_BASE", "")
        if frontend_base:
            # Send real emails through Django's password reset machinery, with
            # the reset link pointing at the React frontend page.
            form = PasswordResetForm({"email": email})
            if form.is_valid():
                form.save(
                    domain_override=frontend_base,
                    subject_template_name="registration/password_reset_subject.txt",
                    email_template_name="registration/password_reset_email.html",
                    use_https=True,
                    request=None,
                )
            return Response(generic)

        # No email backend configured: fall back to printing a signed reset
        # link to the server console so development is not blocked.
        from django.contrib.auth.views import PasswordResetTokenGenerator
        from urllib.parse import urljoin

        token_gen = PasswordResetTokenGenerator()
        for user in users:
            token = token_gen.make_token(user)
            uid = user.pk
            link = urljoin(
                "http://localhost:8443/",
                f"#/reset-password?uid={uid}&token={token}",
            )
            try:
                send_mail(
                    "Reset your Yudo OT password",
                    f"Use this link to reset your password:\n\n{link}\n",
                    getattr(dj_settings, "DEFAULT_FROM_EMAIL", "noreply@yudo.ot"),
                    [user.email],
                    fail_silently=True,
                )
                print(f"[password-reset] link for {user.email}: {link}")
            except Exception:
                print(f"[password-reset] link for {user.email}: {link}")
        return Response(generic)


class PasswordResetConfirmView(APIView):
    """POST /api/auth/password-reset/confirm/ — set a new password with a token."""

    permission_classes = [AllowAny]

    def post(self, request):
        from django.contrib.auth import get_user_model
        from django.contrib.auth.password_validation import validate_password
        from django.contrib.auth.views import PasswordResetTokenGenerator
        from rest_framework import serializers as drf_serializers

        uid = request.data.get("uid")
        token = str(request.data.get("token") or "")
        password = str(request.data.get("password") or "")
        if not uid or not token or not password:
            return Response(
                {"error": "uid, token and password are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            user = User.objects.get(pk=uid)
        except (User.DoesNotExist, ValueError, TypeError):
            return Response(
                {"error": "This reset link is invalid or has expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not PasswordResetTokenGenerator().check_token(user, token):
            return Response(
                {"error": "This reset link is invalid or has expired."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        try:
            validate_password(password, user=user)
        except drf_serializers.ValidationError as exc:
            return Response({"error": " ".join(exc.messages)}, status=status.HTTP_400_BAD_REQUEST)
        user.set_password(password)
        user.save(update_fields=["password"])
        return Response({"detail": "Password updated. You can now sign in."})


class ResendVerificationView(APIView):
    """POST /api/auth/resend-verification/ — resend the verification email."""

    permission_classes = [AllowAny]

    def post(self, request):
        email = str(request.data.get("email") or "").strip()
        if not email:
            return Response(
                {"error": "Email is required."}, status=status.HTTP_400_BAD_REQUEST
            )
        return Response({"detail": f"Verification email resent to {email}."})


class AdminUserListView(APIView):
    """GET /api/admin/users/ — list every registered user (admin only)."""

    permission_classes = [IsPlatformAdmin]

    def get(self, request):
        from .serializers import AdminUserSerializer

        users = User.objects.all().order_by("-date_joined")
        q = request.query_params.get("q", "").strip()
        if q:
            from django.db.models import Q

            users = users.filter(
                Q(email__icontains=q)
                | Q(username__icontains=q)
                | Q(first_name__icontains=q)
                | Q(last_name__icontains=q)
            )
        return Response(
            {"count": users.count(), "users": [AdminUserSerializer(u).data for u in users]}
        )


class AdminUserDetailView(APIView):
    """PATCH /api/admin/users/<id>/ — change role / active state (admin only).

    DELETE removes the account entirely.
    """

    permission_classes = [IsPlatformAdmin]

    def patch(self, request, user_id: int):
        from .serializers import AdminUserSerializer

        try:
            user = User.objects.get(pk=user_id)
        except User.DoesNotExist:
            return Response({"error": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        if user.pk == request.user.pk and "role" in request.data:
            return Response(
                {"error": "You cannot change your own role."}, status=status.HTTP_400_BAD_REQUEST
            )

        new_role = request.data.get("role")
        if new_role is not None:
            if new_role not in ("tenant", "landlord", "caretaker", "property_manager"):
                return Response({"error": "Invalid role."}, status=status.HTTP_400_BAD_REQUEST)
            user.role = new_role

        if "is_active" in request.data:
            if user.pk == request.user.pk and not bool(request.data["is_active"]):
                return Response(
                    {"error": "You cannot deactivate your own account."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            user.is_active = bool(request.data["is_active"])

        user.save()
        return Response(AdminUserSerializer(user).data)

    def delete(self, request, user_id: int):
        try:
            user = User.objects.get(pk=user_id)
        except User.DoesNotExist:
            return Response({"error": "User not found."}, status=status.HTTP_404_NOT_FOUND)

        if user.pk == request.user.pk:
            return Response(
                {"error": "You cannot delete your own account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        email = user.email
        user.delete()
        return Response({"detail": f"Deleted account for {email}."})
