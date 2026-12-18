from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from notifications.models import LandlordNotification

from .models import Grievance

CATEGORY_LABELS = dict(Grievance.CATEGORY_CHOICES)


class GrievanceListView(APIView):
    """GET /api/grievances/ — the signed-in tenant's grievances."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        items = Grievance.objects.filter(tenant=request.user)
        return Response(
            [
                {
                    "id": g.id,
                    "category": g.category,
                    "subject": g.subject,
                    "message": g.message,
                    "status": g.status,
                    "response": g.response,
                    "created_at": g.created_at.isoformat(),
                }
                for g in items
            ]
        )


class GrievanceCreateView(APIView):
    """POST /api/grievances/ — tenant submits a grievance.

    Also pushes a notification so property staff see it in their dashboard
    bell menu immediately.
    """

    permission_classes = [IsAuthenticated]

    def post(self, request):
        subject = str(request.data.get("subject") or "").strip()
        message = str(request.data.get("message") or "").strip()
        category = str(request.data.get("category") or "other").strip().lower()

        if not subject or not message:
            return Response(
                {"error": "Subject and message are required."}, status=400
            )
        if category not in dict(Grievance.CATEGORY_CHOICES):
            category = "other"

        grievance = Grievance.objects.create(
            tenant=request.user, category=category, subject=subject, message=message
        )

        # Notify every landlord / caretaker / property manager account.
        from accounts.models import User

        staff = User.objects.filter(
            role__in=["landlord", "caretaker", "property_manager"], is_active=True
        )
        label = CATEGORY_LABELS.get(category, "Other")
        LandlordNotification.objects.bulk_create(
            [
                LandlordNotification(
                    landlord=member,
                    kind="maintenance",
                    text=(
                        f"New grievance from {request.user.display_name} "
                        f"[{label}]: {subject}"
                    ),
                    channels="in_app",
                    unread=True,
                )
                for member in staff
            ]
        )

        return Response(
            {
                "id": grievance.id,
                "category": grievance.category,
                "subject": grievance.subject,
                "message": grievance.message,
                "status": grievance.status,
                "response": grievance.response,
                "created_at": grievance.created_at.isoformat(),
            },
            status=201,
        )
