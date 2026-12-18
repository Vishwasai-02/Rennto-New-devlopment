"""Room URL routing."""
from django.urls import path
from apps.rooms.interfaces.views import RoomBatchView, RoomDetailView

urlpatterns = [
    path("rooms/batch", RoomBatchView.as_view(), name="direct-rooms-batch"),
    path("rooms/batch/", RoomBatchView.as_view(), name="direct-rooms-batch-slash"),
    path("rooms/<str:room_id>", RoomDetailView.as_view(), name="direct-room-detail"),
    path("rooms/<str:room_id>/", RoomDetailView.as_view(), name="direct-room-detail-slash"),
]
