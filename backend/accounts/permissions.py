from rest_framework.permissions import IsAuthenticated


class IsPlatformAdmin(IsAuthenticated):
    """Permission for platform superusers."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.is_superuser
        )
