from django.utils.timezone import localtime

from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import LandlordNotification, Notification


def _serialize(notification) -> dict:
    return {
        "id": str(notification.id),
        "kind": notification.kind,
        "text": notification.text,
        "channels": notification.channels,
        "unread": notification.unread,
        "created_at": localtime(notification.created_at).isoformat(),
    }


class NotificationListView(APIView):
    """GET /api/notifications/ — the signed-in user's notifications."""

    permission_classes = [IsAuthenticated]

    def get(self, request):
        items = Notification.objects.filter(recipient=request.user)[:50]
        legacy = LandlordNotification.objects.filter(landlord=request.user)[:50]
        merged = sorted(
            [*items, *legacy],
            key=lambda n: n.created_at,
            reverse=True,
        )[:50]
        return Response([_serialize(item) for item in merged])


class MarkNotificationReadView(APIView):
    """POST /api/notifications/<id>/read/."""

    permission_classes = [IsAuthenticated]

    def post(self, request, pk: int):
        Notification.objects.filter(pk=pk, recipient=request.user).update(unread=False)
        LandlordNotification.objects.filter(pk=pk, landlord=request.user).update(unread=False)
        return Response({"detail": "Marked read."})


class MarkAllNotificationsReadView(APIView):
    """POST /api/notifications/read-all/."""

    permission_classes = [IsAuthenticated]

    def post(self, request):
        Notification.objects.filter(recipient=request.user, unread=True).update(unread=False)
        LandlordNotification.objects.filter(landlord=request.user, unread=True).update(
            unread=False
        )
        return Response({"detail": "All marked read."})
