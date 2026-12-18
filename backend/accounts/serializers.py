from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from rest_framework import serializers

from .models import User


class RegisterSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=6)
    confirm_password = serializers.CharField(write_only=True, required=False)

    def validate_password(self, value):
        role = self.initial_data.get("role", "tenant")
        candidate = User(role=role if isinstance(role, str) else "tenant")
        try:
            validate_password(value, candidate)
        except DjangoValidationError as error:
            raise serializers.ValidationError(error.messages) from error
        return value

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "password", "confirm_password", "role"]
        read_only_fields = ["id"]
        extra_kwargs = {"username": {"required": False}}

    def validate_email(self, value):
        if not value:
            raise serializers.ValidationError("Email is required.")
        if User.objects.filter(email__iexact=value).exists():
            raise serializers.ValidationError("An account with this email already exists.")
        return value

    def validate_username(self, value):
        # username is optional in the form; it is generated from the email
        # in create() if not supplied.
        if value and User.objects.filter(username__iexact=value).exists():
            raise serializers.ValidationError("This username is already taken.")
        return value

    def validate(self, attrs):
        confirm = attrs.pop("confirm_password", None)
        if confirm is not None and confirm != attrs.get("password"):
            raise serializers.ValidationError({"confirm_password": "Passwords do not match."})
        role = attrs.get("role", "tenant")
        if role not in ("tenant", "landlord", "caretaker", "property_manager"):
            raise serializers.ValidationError({"role": "Invalid role."})
        return attrs

    def create(self, validated_data):
        password = validated_data.pop("password")
        username = validated_data.get("username") or validated_data.get("email", "")
        validated_data["username"] = username
        user = User(**validated_data)
        user.set_password(password)
        user.save()
        return user


class UserSerializer(serializers.ModelSerializer):
    name = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = ["id", "username", "email", "first_name", "role", "name"]

    def get_name(self, obj):
        return obj.display_name


class AdminUserSerializer(serializers.ModelSerializer):
    """Full user record for the admin dashboard."""

    name = serializers.SerializerMethodField()
    is_active = serializers.BooleanField()
    date_joined = serializers.DateTimeField(read_only=True)
    bookings_count = serializers.SerializerMethodField()

    class Meta:
        model = User
        fields = [
            "id", "username", "email", "first_name", "last_name",
            "role", "name", "is_active", "is_staff", "date_joined",
            "bookings_count",
        ]

    def get_name(self, obj):
        return obj.display_name

    def get_bookings_count(self, obj):
        return obj.bookings.count()
