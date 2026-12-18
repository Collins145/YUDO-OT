from django.urls import path

from .views import (
    NotificationListView as LandlordNotificationListView,
    MarkAllNotificationsReadView,
    MarkNotificationReadView,
)

urlpatterns = [
    path("notifications/", LandlordNotificationListView.as_view(), name="notifications-list"),
    path("notifications/<int:pk>/read/", MarkNotificationReadView.as_view(), name="notification-read"),
    path("notifications/read-all/", MarkAllNotificationsReadView.as_view(), name="notifications-read-all"),
]
