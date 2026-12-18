"""Routing for Property and Room APIs supporting both trailing slash and non-trailing slash."""
from django.urls import path
from apps.properties.room_views import (
    RoomBatchView,
    RoomDetailView,
    RoomListCreateView,
)
from apps.properties.interfaces.views import PropertyDetailView, PropertyListCreateView

urlpatterns = [
    # Property list & create
    path("properties", PropertyListCreateView.as_view(), name="property-list-create"),
    path("properties/", PropertyListCreateView.as_view(), name="property-list-create-slash"),
    path("properties/<str:property_id>", PropertyDetailView.as_view(), name="property-detail"),
    path("properties/<str:property_id>/", PropertyDetailView.as_view(), name="property-detail-slash"),

    # Nested Room endpoints under Property
    path("properties/<str:property_id>/rooms", RoomListCreateView.as_view(), name="property-rooms-list-create"),
    path("properties/<str:property_id>/rooms/", RoomListCreateView.as_view(), name="property-rooms-list-create-slash"),
    path("properties/<str:property_id>/rooms/batch", RoomBatchView.as_view(), name="property-rooms-batch"),
    path("properties/<str:property_id>/rooms/batch/", RoomBatchView.as_view(), name="property-rooms-batch-slash"),
    path("properties/<str:property_id>/rooms/<str:room_id>", RoomDetailView.as_view(), name="property-room-detail"),
    path("properties/<str:property_id>/rooms/<str:room_id>/", RoomDetailView.as_view(), name="property-room-detail-slash"),

    # Direct Room endpoints
    path("rooms/batch", RoomBatchView.as_view(), name="rooms-batch"),
    path("rooms/batch/", RoomBatchView.as_view(), name="rooms-batch-slash"),
    path("rooms/<str:room_id>", RoomDetailView.as_view(), name="room-detail"),
    path("rooms/<str:room_id>/", RoomDetailView.as_view(), name="room-detail-slash"),
]

