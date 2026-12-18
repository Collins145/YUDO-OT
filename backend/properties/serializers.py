from rest_framework import serializers

from .models import BookingRequest, ListingReview, Property


class PropertySerializer(serializers.ModelSerializer):
    roomType = serializers.CharField(source="room_type")
    propertyType = serializers.CharField(source="type")

    def to_representation(self, instance):
        data = super().to_representation(instance)
        # Prefer an uploaded photo over the URL field.
        if getattr(instance, "image", None):
            try:
                data["img"] = instance.image.url
            except Exception:
                pass
        return data

    class Meta:
        model = Property
        fields = [
            "id", "img", "name", "location", "beds", "baths", "area",
            "price", "rating", "reviews", "propertyType", "roomType",
            "county", "town", "locality", "available", "description",
            "amenities", "deposit",
        ]


class LandlordPropertySerializer(PropertySerializer):
    class Meta(PropertySerializer.Meta):
        fields = PropertySerializer.Meta.fields + [
            "verification_status",
            "review_notes",
            "created_at",
        ]


class AdminPropertySerializer(LandlordPropertySerializer):
    owner_id = serializers.IntegerField(read_only=True, allow_null=True)
    owner_name = serializers.CharField(
        source="owner.display_name", read_only=True, default=""
    )
    owner_email = serializers.EmailField(
        source="owner.email", read_only=True, default=""
    )

    class Meta(LandlordPropertySerializer.Meta):
        fields = LandlordPropertySerializer.Meta.fields + [
            "owner_id",
            "owner_name",
            "owner_email",
        ]


class PropertySubmissionSerializer(serializers.ModelSerializer):
    image = serializers.ImageField(required=False, allow_null=True, write_only=True)

    class Meta:
        model = Property
        fields = [
            "name",
            "location",
            "county",
            "town",
            "locality",
            "type",
            "room_type",
            "beds",
            "baths",
            "area",
            "price",
            "deposit",
            "img",
            "image",
            "description",
            "amenities",
            "available",
        ]

    def validate(self, attrs):
        price = attrs.get("price", getattr(self.instance, "price", 0))
        if price <= 0:
            raise serializers.ValidationError(
                {"price": "Monthly rent must be greater than zero."}
            )
        return attrs

    def validate_amenities(self, value):
        if not isinstance(value, list) or any(
            not isinstance(item, str) or not item.strip() for item in value
        ):
            raise serializers.ValidationError(
                "Enter amenities as a list of non-empty strings."
            )
        return [item.strip() for item in value]

    def update(self, instance, validated_data):
        if any(field != "available" for field in validated_data):
            instance.verification_status = Property.VerificationStatus.PENDING_REVIEW
            instance.review_notes = ""
            instance.reviewed_at = None
            instance.reviewed_by = None
        return super().update(instance, validated_data)


class ListingReviewSerializer(serializers.ModelSerializer):
    """A tenant review, only allowed from tenants with an approved booking."""

    class Meta:
        model = ListingReview
        fields = [
            "id",
            "property_ref",
            "rating",
            "comment",
            "created_at",
        ]
        read_only_fields = ["id", "created_at"]


class BookingRequestSerializer(serializers.ModelSerializer):
    property_id = serializers.IntegerField(source="property_ref.pk", required=False)

    class Meta:
        model = BookingRequest
        fields = ["id", "property_id", "property_name", "phone", "move_in_date", "message", "status", "created_at"]
        read_only_fields = ["id", "property_name", "status", "created_at"]

    def create(self, validated_data):
        # Flatten the nested property reference.
        property_ref = validated_data.pop("property_ref", None)
        request = self.context["request"]
        instance = BookingRequest.objects.create(
            property_ref=property_ref,
            property_name=property_ref.name if property_ref else "",
            user=request.user if request.user.is_authenticated else None,
            **validated_data,
        )
        return instance
