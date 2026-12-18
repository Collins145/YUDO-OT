from rest_framework import serializers

from notifications.models import notify
from .models import Lease, Payment


class LeaseSerializer(serializers.ModelSerializer):
    property_name = serializers.CharField(source="property_ref.name", read_only=True)
    tenant_name = serializers.CharField(source="tenant.display_name", read_only=True)
    tenant_email = serializers.EmailField(source="tenant.email", read_only=True)

    class Meta:
        model = Lease
        fields = [
            "id",
            "property_ref",
            "property_name",
            "tenant",
            "tenant_name",
            "tenant_email",
            "booking",
            "start_date",
            "end_date",
            "monthly_rent",
            "deposit_paid",
            "status",
            "notes",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["landlord", "created_at", "updated_at"]

    def validate(self, attrs):
        start = attrs.get("start_date", getattr(self.instance, "start_date", None))
        end = attrs.get("end_date", getattr(self.instance, "end_date", None))
        if start and end and end < start:
            raise serializers.ValidationError(
                {"end_date": "End date cannot be before the start date."}
            )
        rent = attrs.get("monthly_rent", getattr(self.instance, "monthly_rent", 0))
        if rent <= 0:
            raise serializers.ValidationError(
                {"monthly_rent": "Monthly rent must be greater than zero."}
            )
        return attrs


class LeaseCreateSerializer(LeaseSerializer):
    """Landlord-facing creation: tenant + property are chosen explicitly."""

    class Meta(LeaseSerializer.Meta):
        read_only_fields = LeaseSerializer.Meta.read_only_fields + [
            "booking",
            "property_name",
            "tenant_name",
            "tenant_email",
        ]

    def create(self, validated_data):
        request = self.context["request"]
        lease = Lease.objects.create(landlord=request.user, **validated_data)
        notify(
            lease.tenant,
            kind="lease",
            text=f"A lease for {lease.property_ref.name} has been created for you. "
            f"Monthly rent: KSh {lease.monthly_rent:,}.",
        )
        return lease


class PaymentSerializer(serializers.ModelSerializer):
    lease_id = serializers.IntegerField(source="lease.pk", read_only=True)

    class Meta:
        model = Payment
        fields = [
            "id",
            "lease",
            "lease_id",
            "kind",
            "amount",
            "period",
            "status",
            "reference",
            "method",
            "mpesa_receipt",
            "paid_at",
            "created_at",
        ]
        read_only_fields = ["status", "paid_at", "created_at"]
