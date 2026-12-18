"""API Views for Room creation, editing, deletion, and bulk operations."""
from __future__ import annotations

from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.identity.permissions import IsOwner
from apps.properties.room_serializers import (
    BatchRoomRequestSerializer,
    CreateRoomRequestSerializer,
    RoomResponseSerializer,
    UpdateRoomRequestSerializer,
)
from apps.properties.room_services import (
    batch_room_operations_use_case,
    create_room_use_case,
    delete_room_use_case,
    get_room_detail_use_case,
    list_rooms_use_case,
    update_room_use_case,
)
from shared.idempotency import handle_idempotency
from shared.response import standard_response


class RoomListCreateView(APIView):
    """
    GET /properties/{property_id}/rooms - List rooms under a property.
    POST /properties/{property_id}/rooms - Create a new room on a floor.
    """

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsOwner()]
        return [AllowAny()]

    @extend_schema(
        summary="List Rooms",
        description="List all rooms belonging to a property, optionally filtered by floor or AC type.",
        parameters=[
            OpenApiParameter(name="floorId", description="Filter by Floor ID or number", required=False, type=str),
            OpenApiParameter(name="acType", description="Filter by AC or Non AC", required=False, type=str),
        ],
        responses={200: RoomResponseSerializer(many=True)},
    )
    def get(self, request: Request, property_id: str) -> Response:
        floor_id = request.query_params.get("floorId") or request.query_params.get("floor_id")
        ac_type = request.query_params.get("acType") or request.query_params.get("ac_type")
        owner_mobile = getattr(request.user, "mobile", None) if request.user.is_authenticated else None

        rooms = list_rooms_use_case(
            property_id=str(property_id),
            owner_mobile=owner_mobile,
            floor_id=floor_id,
            ac_type=ac_type,
        )
        from shared.pagination import StandardPagination
        return StandardPagination.paginate_and_respond(request, rooms, view=self)

    @extend_schema(
        summary="Create Room",
        description="Add a new room to a floor in the owner's property.",
        request=CreateRoomRequestSerializer,
        responses={201: RoomResponseSerializer},
    )
    def post(self, request: Request, property_id: str) -> Response:
        serializer = CreateRoomRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        def _execute():
            room = create_room_use_case(
                property_id=str(property_id),
                owner_mobile=request.user.mobile,
                data=serializer.validated_data,
            )
            out = RoomResponseSerializer(room)
            request_id = getattr(request, "request_id", "req_unknown")
            return standard_response(data=out.data, meta={"requestId": request_id}, status_code=status.HTTP_201_CREATED)

        return handle_idempotency(request, _execute)


class RoomDetailView(APIView):
    """
    GET, PATCH, PUT, DELETE /properties/{property_id}/rooms/{room_id}
    or /rooms/{room_id}
    """

    def get_permissions(self):
        if self.request.method in ("PATCH", "PUT", "DELETE"):
            return [IsAuthenticated(), IsOwner()]
        return [AllowAny()]

    @extend_schema(summary="Get Room Details", responses={200: RoomResponseSerializer})
    def get(self, request: Request, room_id: str, property_id: str = "") -> Response:
        owner_mobile = getattr(request.user, "mobile", None) if request.user.is_authenticated else None
        room = get_room_detail_use_case(
            property_id=str(property_id) if property_id else None,
            room_id=str(room_id),
            owner_mobile=owner_mobile,
        )
        out = RoomResponseSerializer(room)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id})

    @extend_schema(
        summary="Update Room",
        description="Update room details including room number, sharing/bed count, AC type, and rent.",
        request=UpdateRoomRequestSerializer,
        responses={200: RoomResponseSerializer},
    )
    def patch(self, request: Request, room_id: str, property_id: str = "") -> Response:
        return self._handle_update(request, room_id, property_id)

    def put(self, request: Request, room_id: str, property_id: str = "") -> Response:
        return self._handle_update(request, room_id, property_id)

    def _handle_update(self, request: Request, room_id: str, property_id: str) -> Response:
        serializer = UpdateRoomRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        updated_room = update_room_use_case(
            property_id=str(property_id) if property_id else None,
            room_id=str(room_id),
            owner_mobile=request.user.mobile,
            data=serializer.validated_data,
        )
        out = RoomResponseSerializer(updated_room)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id})

    @extend_schema(summary="Delete Room", description="Delete a room from a floor and synchronize layout.")
    def delete(self, request: Request, room_id: str, property_id: str = "") -> Response:
        delete_room_use_case(
            property_id=str(property_id) if property_id else None,
            room_id=str(room_id),
            owner_mobile=request.user.mobile,
        )
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data={"message": f"Room '{room_id}' deleted successfully."},
            meta={"requestId": request_id},
        )


class RoomBatchView(APIView):
    """
    POST /properties/{property_id}/rooms/batch
    or /rooms/batch
    Bulk room selection operations (batch update beds/sharing, batch AC, batch delete, batch create).
    """
    permission_classes = [IsAuthenticated, IsOwner]
    serializer_class = BatchRoomRequestSerializer

    @extend_schema(
        summary="Batch Room Operations",
        description="Perform bulk room selection operations (e.g. batch apply sharing and AC type across multiple rooms).",
        request=BatchRoomRequestSerializer,
    )
    def post(self, request: Request, property_id: str = "") -> Response:
        serializer = BatchRoomRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        prop_id = property_id or request.data.get("propertyId") or request.data.get("property_id")
        if not prop_id:
            from shared.exceptions import ValidationError
            raise ValidationError(message="Property ID is required for batch room operations.")

        result = batch_room_operations_use_case(
            property_id=str(prop_id),
            owner_mobile=request.user.mobile,
            data=serializer.validated_data,
        )
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})

