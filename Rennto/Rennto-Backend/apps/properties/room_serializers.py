"""Serializers for Room aggregate and bulk room operations."""
from __future__ import annotations

from rest_framework import serializers
from apps.properties.models import BuildingFloor, BuildingRoom


class BuildingRoomSerializer(serializers.ModelSerializer):
    """Full serializer for BuildingRoom."""
    class Meta:
        model = BuildingRoom
        fields = [
            "id",
            "number",
            "sharing",
            "bed_count",
            "ac_type",
            "is_ac",
            "rent",
            "created_at",
            "updated_at",
        ]


class BuildingFloorSerializer(serializers.ModelSerializer):
    """Serializer for BuildingFloor including nested rooms."""
    rooms = BuildingRoomSerializer(source="floor_rooms", many=True, read_only=True)

    class Meta:
        model = BuildingFloor
        fields = [
            "id",
            "name",
            "floor_number",
            "rooms",
            "created_at",
            "updated_at",
        ]


class RoomResponseSerializer(serializers.ModelSerializer):
    """Output serializer for single room."""
    roomNumber = serializers.CharField(source="number", read_only=True)
    roomNo = serializers.CharField(source="number", read_only=True)
    sharingType = serializers.CharField(source="sharing", read_only=True)
    bedCount = serializers.IntegerField(source="bed_count", read_only=True)
    beds = serializers.SerializerMethodField()
    acType = serializers.CharField(source="ac_type", read_only=True)
    isAc = serializers.BooleanField(source="is_ac", read_only=True)
    price = serializers.DecimalField(source="rent", max_digits=10, decimal_places=2, read_only=True)
    floorId = serializers.CharField(source="floor.id", read_only=True)
    floorName = serializers.CharField(source="floor.name", read_only=True)
    floorNumber = serializers.IntegerField(source="floor.floor_number", read_only=True)

    class Meta:
        model = BuildingRoom
        fields = [
            "id",
            "number",
            "roomNumber",
            "roomNo",
            "sharing",
            "sharingType",
            "bedCount",
            "beds",
            "acType",
            "isAc",
            "rent",
            "price",
            "floorId",
            "floorName",
            "floorNumber",
            "created_at",
            "updated_at",
        ]

    def get_beds(self, obj: BuildingRoom) -> list[str]:
        count = max(1, obj.bed_count or 1)
        return [f"Bed {i + 1}" for i in range(count)]


class CreateRoomRequestSerializer(serializers.Serializer):
    """Payload to create a single room."""
    floorId = serializers.CharField(required=False, allow_blank=True)
    floorName = serializers.CharField(required=False, allow_blank=True)
    number = serializers.CharField(required=False, allow_blank=True, max_length=50)
    roomNumber = serializers.CharField(required=False, allow_blank=True, max_length=50)
    roomNo = serializers.CharField(required=False, allow_blank=True, max_length=50)
    sharing = serializers.CharField(required=False, allow_blank=True, default="1 Sharing")
    sharingType = serializers.CharField(required=False, allow_blank=True)
    bedCount = serializers.IntegerField(required=False, min_value=1, default=1)
    acType = serializers.ChoiceField(
        choices=BuildingRoom.ACType.choices,
        required=False,
        default=BuildingRoom.ACType.NON_AC,
    )
    isAc = serializers.BooleanField(required=False, default=False)
    rent = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, allow_null=True)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, allow_null=True)


class UpdateRoomRequestSerializer(serializers.Serializer):
    """Payload to update an existing room."""
    number = serializers.CharField(required=False, allow_blank=True, max_length=50)
    roomNumber = serializers.CharField(required=False, allow_blank=True, max_length=50)
    roomNo = serializers.CharField(required=False, allow_blank=True, max_length=50)
    sharing = serializers.CharField(required=False, allow_blank=True)
    sharingType = serializers.CharField(required=False, allow_blank=True)
    bedCount = serializers.IntegerField(required=False, min_value=1)
    acType = serializers.ChoiceField(
        choices=BuildingRoom.ACType.choices,
        required=False,
    )
    isAc = serializers.BooleanField(required=False)
    rent = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, allow_null=True)
    price = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, allow_null=True)


class BatchUpdateRoomsSerializer(serializers.Serializer):
    roomIds = serializers.ListField(child=serializers.CharField(), required=True)
    bedCount = serializers.IntegerField(required=False, min_value=1)
    sharing = serializers.CharField(required=False, allow_blank=True)
    acType = serializers.ChoiceField(choices=BuildingRoom.ACType.choices, required=False)
    isAc = serializers.BooleanField(required=False)
    rent = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, allow_null=True)


class BatchDeleteRoomsSerializer(serializers.Serializer):
    roomIds = serializers.ListField(child=serializers.CharField(), required=True)


class BatchRoomRequestSerializer(serializers.Serializer):
    """Payload for bulk room selection operations (batch edit sharing/beds, batch AC, or delete)."""
    action = serializers.ChoiceField(choices=["update", "delete", "create"], required=False, default="update")
    roomIds = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    selectedRoomIds = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    bedCount = serializers.IntegerField(required=False, min_value=1)
    sharing = serializers.CharField(required=False, allow_blank=True)
    acType = serializers.ChoiceField(
        choices=BuildingRoom.ACType.choices,
        required=False,
    )
    isAc = serializers.BooleanField(required=False)
    rent = serializers.DecimalField(max_digits=10, decimal_places=2, required=False, allow_null=True)
    floorId = serializers.CharField(required=False, allow_blank=True)
    rooms = serializers.ListField(child=serializers.DictField(), required=False, default=list)


RoomBatchOperationSerializer = BatchRoomRequestSerializer

