from django.urls import path

from .views import GrievanceCreateView, GrievanceListView

urlpatterns = [
    path("grievances/", GrievanceListView.as_view(), name="grievances-list"),
    path("grievances/new/", GrievanceCreateView.as_view(), name="grievances-create"),
]
