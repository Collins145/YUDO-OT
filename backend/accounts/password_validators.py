from django.contrib.auth import get_user_model
from django.core.exceptions import ValidationError


PROPERTY_TEAM_ROLES = {"landlord", "caretaker", "property_manager"}


def password_matches_other_role(password, user):
    User = get_user_model()
    if user.is_superuser:
        other_role_users = User.objects.filter(role__in=PROPERTY_TEAM_ROLES)
    elif user.role in PROPERTY_TEAM_ROLES:
        other_role_users = User.objects.filter(is_superuser=True)
    else:
        return False

    if user.pk is not None:
        other_role_users = other_role_users.exclude(pk=user.pk)
    return any(
        other_user.check_password(password)
        for other_user in other_role_users.iterator()
    )


class DistinctPlatformAdminPasswordValidator:
    def validate(self, password, user=None):
        if not user or not password_matches_other_role(password, user):
            return

        if user.is_superuser:
            message = (
                "Administrator passwords must differ from landlord, caretaker, "
                "and property manager passwords."
            )
        else:
            message = (
                "Landlord, caretaker, and property manager passwords must "
                "differ from administrator passwords."
            )
        raise ValidationError(message, code="password_not_distinct")

    def get_help_text(self):
        return (
            "Use a different password for administrator accounts than for "
            "landlords, caretakers, and property managers."
        )
