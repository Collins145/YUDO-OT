import logging
import uuid
from datetime import date

from django.db.models import Sum
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from notifications.models import LandlordNotification, notify
from properties.models import BookingRequest, Property

from . import mpesa
from .models import Lease, Payment
from .serializers import LeaseCreateSerializer, LeaseSerializer, PaymentSerializer

logger = logging.getLogger(__name__)


def _is_property_side(user) -> bool:
    return user.role in ("landlord", "caretaker", "property_manager") or user.is_staff


def _notify_landlord(user, text: str) -> None:
    if user:
        LandlordNotification.objects.create(landlord=user, kind="payment", text=text)


class TenantLeaseListView(APIView):
    """GET /api/leases/mine/ — leases for the signed-in tenant."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        leases = Lease.objects.filter(tenant=request.user).select_related("property_ref")
        data = LeaseSerializer(leases, many=True).data
        for item, lease in zip(data, leases):
            totals = lease.payments.filter(status="paid").aggregate(total=Sum("amount"))
            expected = lease.monthly_rent
            item["total_paid"] = totals["total"] or 0
            item["balance"] = max(expected - (totals["total"] or 0), 0)
        return Response(data)


class LandlordLeaseListView(APIView):
    """GET/POST /api/leases/landlord/ — manage the signed-in landlord's leases."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        if not _is_property_side(request.user):
            return Response(
                {"error": "Only landlords and property managers can view leases."},
                status=status.HTTP_403_FORBIDDEN,
            )
        leases = Lease.objects.filter(landlord=request.user).select_related(
            "property_ref", "tenant"
        )
        return Response(LeaseSerializer(leases, many=True).data)

    def post(self, request):
        if not _is_property_side(request.user):
            return Response(
                {"error": "Only landlords and property managers can create leases."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = LeaseCreateSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        lease = serializer.save()
        return Response(LeaseSerializer(lease).data, status=status.HTTP_201_CREATED)


class LeaseDetailView(APIView):
    """GET/PATCH /api/leases/<id>/ — visible to the tenant or the landlord."""

    permission_classes = [IsAuthenticated]

    def _get_lease(self, request, lease_id):
        qs = Lease.objects.select_related("property_ref", "tenant")
        if _is_property_side(request.user):
            return qs.get(pk=lease_id, landlord=request.user)
        return qs.get(pk=lease_id, tenant=request.user)

    def get(self, request, lease_id: int):
        try:
            lease = self._get_lease(request, lease_id)
        except Lease.DoesNotExist:
            return Response({"error": "Lease not found."}, status=status.HTTP_404_NOT_FOUND)
        data = LeaseSerializer(lease).data
        payments = PaymentSerializer(lease.payments.all(), many=True).data
        data["payments"] = payments
        data["total_paid"] = lease.payments.filter(status="paid").aggregate(
            t=Sum("amount")
        )["t"] or 0
        return Response(data)

    def patch(self, request, lease_id: int):
        if not _is_property_side(request.user):
            return Response(
                {"error": "Only the landlord can update a lease."},
                status=status.HTTP_403_FORBIDDEN,
            )
        try:
            lease = self._get_lease(request, lease_id)
        except Lease.DoesNotExist:
            return Response({"error": "Lease not found."}, status=status.HTTP_404_NOT_FOUND)
        serializer = LeaseCreateSerializer(
            lease, data=request.data, partial=True, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        lease = serializer.save()
        return Response(LeaseSerializer(lease).data)


class LeasePaymentCreateView(APIView):
    """POST /api/leases/<id>/payments/ — record a payment against a lease."""

    permission_classes = [IsAuthenticated]

    def post(self, request, lease_id: int):
        if not _is_property_side(request.user):
            return Response(
                {"error": "Only landlords and property managers can record payments."},
                status=status.HTTP_403_FORBIDDEN,
            )
        try:
            lease = Lease.objects.get(pk=lease_id, landlord=request.user)
        except Lease.DoesNotExist:
            return Response({"error": "Lease not found."}, status=status.HTTP_404_NOT_FOUND)

        kind = request.data.get("kind", "rent")
        amount = request.data.get("amount")
        period = str(request.data.get("period") or "").strip()
        if kind not in {"rent", "deposit"}:
            return Response({"error": "Payment kind must be rent or deposit."},
                            status=status.HTTP_400_BAD_REQUEST)
        try:
            amount = int(amount)
        except (TypeError, ValueError):
            return Response({"error": "Amount must be a number."},
                            status=status.HTTP_400_BAD_REQUEST)
        if amount <= 0:
            return Response({"error": "Amount must be greater than zero."},
                            status=status.HTTP_400_BAD_REQUEST)

        payment = Payment.objects.create(
            lease=lease,
            kind=kind,
            amount=amount,
            period=period,
            status="paid",
            reference=f"PAY-{uuid.uuid4().hex[:10].upper()}",
            paid_at=timezone.now(),
        )
        notify(
            lease.tenant,
            kind="payment",
            text=f"Payment of KSh {amount:,} received for "
            f"{lease.property_ref.name}{f' ({period})' if period else ''}.",
        )
        _notify_landlord(
            lease.landlord,
            f"KSh {amount:,} {kind} payment received from {lease.tenant.display_name} "
            f"for {lease.property_ref.name}.",
        )
        return Response(PaymentSerializer(payment).data, status=status.HTTP_201_CREATED)


class LeasePaymentListView(APIView):
    """GET /api/leases/<id>/payments/ — payment history for a lease."""

    permission_classes = [IsAuthenticated]

    def get(self, request, lease_id: int):
        qs = Lease.objects.filter(pk=lease_id)
        qs = qs.filter(landlord=request.user) if _is_property_side(request.user) else qs.filter(
            tenant=request.user
        )
        try:
            lease = qs.get()
        except Lease.DoesNotExist:
            return Response({"error": "Lease not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(PaymentSerializer(lease.payments.all(), many=True).data)


class BookingApprovalLeaseView(APIView):
    """POST /api/bookings/<id>/create-lease/ — turn an approved booking into a lease."""

    permission_classes = [IsAuthenticated]

    def post(self, request, booking_id: int):
        if not _is_property_side(request.user):
            return Response(
                {"error": "Only landlords and property managers can create leases."},
                status=status.HTTP_403_FORBIDDEN,
            )
        try:
            booking = BookingRequest.objects.select_related("property_ref", "user").get(
                pk=booking_id
            )
        except BookingRequest.DoesNotExist:
            return Response(
                {"error": "Booking request not found."}, status=status.HTTP_404_NOT_FOUND
            )
        # Resolve the property: prefer the direct link, fall back to matching
        # by the stored name (older bookings may have no property_ref).
        property_ref = booking.property_ref
        if property_ref is None and booking.property_name:
            property_ref = (
                Property.objects.filter(name__iexact=booking.property_name)
                .order_by("owner__isnull=True")  # owned listing first
                .first()
            )
        is_owner = (
            request.user.is_superuser
            or (property_ref is not None and property_ref.owner == request.user)
        )
        if property_ref is None or not is_owner:
            return Response(
                {"error": "This booking does not belong to one of your listings."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if booking.status != "approved":
            return Response(
                {"error": "Only approved bookings can become leases."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if booking.user is None:
            return Response(
                {"error": "This booking has no registered tenant account."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if booking.leases.exists():
            lease = booking.leases.first()
            return Response(LeaseSerializer(lease).data)

        lease = Lease.objects.create(
            property_ref=property_ref,
            tenant=booking.user,
            landlord=property_ref.owner or request.user,
            booking=booking,
            start_date=date.today(),
            monthly_rent=property_ref.price,
            deposit_paid=property_ref.deposit,
            status="draft",
        )
        notify(
            booking.user,
            kind="lease",
            text=f"Your booking for {property_ref.name} was approved and a draft "
            f"lease is ready. Monthly rent: KSh {lease.monthly_rent:,}.",
        )
        return Response(LeaseSerializer(lease).data, status=status.HTTP_201_CREATED)
class LeaseMpesaPayView(APIView):
    """POST /api/leases/<id>/mpesa/pay/ — tenant initiates an STK push for rent."""

    permission_classes = [IsAuthenticated]

    def post(self, request, lease_id: int):
        try:
            lease = Lease.objects.get(pk=lease_id, tenant=request.user)
        except Lease.DoesNotExist:
            return Response({"error": "Lease not found."}, status=status.HTTP_404_NOT_FOUND)
        if lease.status not in ("draft", "active"):
            return Response(
                {"error": "This lease is not active for payments."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        phone = str(request.data.get("phone") or "").strip()
        if not phone:
            return Response(
                {"error": "The M-Pesa phone number is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        try:
            push = mpesa.stk_push(
                phone=phone,
                amount=lease.monthly_rent,
                reference=f"LEASE{lease.id}",
                description=f"Rent for {lease.property_ref.name}",
            )
        except mpesa.MpesaError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)

        period = timezone.localdate().strftime("%Y-%m")
        payment = Payment.objects.create(
            lease=lease,
            kind="rent",
            amount=lease.monthly_rent,
            period=period,
            status="pending",
            reference=f"MPESA-{uuid.uuid4().hex[:10].upper()}",
            method="mpesa",
            mpesa_phone=mpesa._normalize_phone(phone),
            mpesa_checkout_id=push["checkout_request_id"],
        )
        return Response(
            {
                "payment_id": payment.id,
                "checkout_request_id": push["checkout_request_id"],
                "message": "Check your phone and enter your M-Pesa PIN to complete the payment.",
            },
            status=status.HTTP_201_CREATED,
        )


class LeaseMpesaStatusView(APIView):
    """GET /api/leases/payments/<payment_id>/status/ — poll an STK push result."""

    permission_classes = [IsAuthenticated]

    def get(self, request, payment_id: int):
        try:
            payment = Payment.objects.select_related("lease").get(
                pk=payment_id, lease__tenant=request.user
            )
        except Payment.DoesNotExist:
            return Response({"error": "Payment not found."}, status=status.HTTP_404_NOT_FOUND)
        return Response(
            {
                "status": payment.status,
                "receipt": payment.mpesa_receipt,
                "result_desc": payment.mpesa_result_desc,
            }
        )


class MpesaCallbackView(APIView):
    """POST /api/leases/mpesa/callback/ — Safaricom posts the STK push result here.

    Public endpoint (no auth): Daraja cannot authenticate, the payload is
    matched by CheckoutRequestID. Tenant + landlord are notified on completion.
    """

    permission_classes = []

    def post(self, request):
        body = request.data if isinstance(request.data, dict) else {}
        callback = body.get("Body", {}).get("stkCallback", {})
        checkout_id = callback.get("CheckoutRequestID", "")
        result_code = callback.get("ResultCode")
        result_desc = callback.get("ResultDesc", "")

        payment = Payment.objects.filter(mpesa_checkout_id=checkout_id).select_related("lease").first()
        if payment is None:
            logger.warning("M-Pesa callback for unknown checkout id %s", checkout_id)
            return Response({"result": "ignored"})

        if result_code == 0:
            items = callback.get("CallbackMetadata", {}).get("Item", []) or []
            receipt = next(
                (str(i.get("Value")) for i in items if i.get("Name") == "MpesaReceiptNumber"),
                "",
            )
            payment.status = "paid"
            payment.reference = receipt or payment.reference
            payment.mpesa_receipt = receipt
            payment.mpesa_result_desc = result_desc
            payment.paid_at = timezone.now()
            payment.save(
                update_fields=[
                    "status",
                    "reference",
                    "mpesa_receipt",
                    "mpesa_result_desc",
                    "paid_at",
                ]
            )
            lease = payment.lease
            notify(
                lease.tenant,
                kind="payment",
                text=f"M-Pesa payment of KSh {payment.amount:,} received for "
                f"{lease.property_ref.name}. Receipt: {receipt or payment.reference}.",
            )
            _notify_landlord(
                lease.landlord,
                f"M-Pesa rent payment of KSh {payment.amount:,} received from "
                f"{lease.tenant.display_name} for {lease.property_ref.name}.",
            )
        else:
            payment.status = "failed"
            payment.mpesa_result_desc = result_desc
            payment.save(update_fields=["status", "mpesa_result_desc"])
        return Response({"result": "ok"})
