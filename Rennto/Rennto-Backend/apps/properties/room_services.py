"""Services and use cases for room creation, editing, deletion, and bulk operations."""
from __future__ import annotations

from typing import Any, Dict, List, Optional
from django.db import transaction

from apps.properties.models import BuildingFloor, BuildingRoom, Property
from apps.properties.infrastructure.repositories import PropertyRepository
from apps.properties.room_repositories import RoomRepository
from shared.exceptions import ResourceNotFoundError, ValidationError


def _resolve_property(property_id: str, owner_mobile: Optional[str] = None) -> Property:
    """Resolve property and enforce owner access if owner_mobile is specified."""
    property_obj = PropertyRepository.get_by_id(property_id=property_id, owner_mobile=owner_mobile)
    if not property_obj:
        raise ResourceNotFoundError(message=f"Property '{property_id}' not found or access denied.")
    return property_obj


def list_rooms_use_case(
    property_id: str,
    owner_mobile: Optional[str] = None,
    floor_id: Optional[str] = None,
    ac_type: Optional[str] = None,
) -> List[Dict[str, Any]]:
    """List all rooms for a property with floor details."""
    property_obj = _resolve_property(property_id=property_id, owner_mobile=owner_mobile)
    rooms_qs = RoomRepository.list_rooms(property_obj=property_obj, floor_id=floor_id, ac_type=ac_type)
    return [
        {
            "id": str(rm.id),
            "floorId": str(rm.floor_id),
            "floorName": rm.floor.name,
            "floorNumber": rm.floor.floor_number,
            "number": rm.number,
            "roomNumber": rm.number,
            "roomNo": rm.number,
            "sharing": rm.sharing,
            "sharingType": rm.sharing,
            "bedCount": rm.bed_count,
            "beds": [f"Bed {b + 1}" for b in range(max(1, rm.bed_count))],
            "acType": rm.ac_type,
            "isAc": rm.is_ac,
            "rent": float(rm.rent) if rm.rent is not None else float(property_obj.basic_rent or 0.0),
            "price": float(rm.rent) if rm.rent is not None else float(property_obj.basic_rent or 0.0),
        }
        for rm in rooms_qs
    ]


def create_room_use_case(property_id: str, owner_mobile: str, data: Dict[str, Any]) -> BuildingRoom:
    """Create a new room under a specific floor within an owner's property."""
    property_obj = _resolve_property(property_id=property_id, owner_mobile=owner_mobile)

    floor_id_param = data.get("floorId") or data.get("floor_id") or data.get("floorNumber") or data.get("floorNo")
    floor_obj = None

    if floor_id_param:
        floor_obj = property_obj.building_floors.filter(id=floor_id_param).first()
        if not floor_obj:
            try:
                f_num = int(floor_id_param)
                floor_obj = property_obj.building_floors.filter(floor_number=f_num).first()
            except (ValueError, TypeError):
                floor_obj = property_obj.building_floors.filter(name__iexact=str(floor_id_param)).first()

    if not floor_obj:
        floor_name = str(data.get("floorName") or data.get("floor_name") or "Floor 1")
        floor_obj = property_obj.building_floors.first()
        if not floor_obj:
            floor_obj = BuildingFloor.objects.create(
                property=property_obj,
                name=floor_name,
                floor_number=1,
            )

    room_number = (
        data.get("number")
        or data.get("roomNumber")
        or data.get("roomNo")
        or data.get("room_number")
    )
    if not room_number:
        existing_count = floor_obj.floor_rooms.count()
        room_number = f"{floor_obj.floor_number}{existing_count + 1:02d}"

    room_data = {
        "number": str(room_number).strip(),
        "sharing": data.get("sharing") or data.get("sharingType"),
        "bedCount": data.get("bedCount") or data.get("bed_count") or data.get("beds"),
        "acType": data.get("acType") or data.get("ac_type") or ("AC" if data.get("isAc") else "Non AC"),
        "isAc": data.get("isAc") or data.get("is_ac"),
        "rent": data.get("rent") or data.get("price"),
    }

    with transaction.atomic():
        return RoomRepository.create_room(floor=floor_obj, data=room_data)


def get_room_detail_use_case(
    property_id: Optional[str],
    room_id: str,
    owner_mobile: Optional[str] = None,
) -> BuildingRoom:
    """Retrieve room details with ownership verification."""
    prop_obj = _resolve_property(property_id, owner_mobile) if property_id else None
    room = RoomRepository.get_room(room_id=room_id, property_obj=prop_obj)
    if not room:
        raise ResourceNotFoundError(message=f"Room '{room_id}' not found.")
    if owner_mobile and room.floor.property.owner_id != owner_mobile:
        from apps.owners.repositories import OwnerRepository
        owner = OwnerRepository.get_by_mobile(owner_mobile)
        if not owner or room.floor.property.owner != owner:
            raise ResourceNotFoundError(message="Room not found or access denied.")
    return room


def update_room_use_case(
    property_id: Optional[str],
    room_id: str,
    owner_mobile: str,
    data: Dict[str, Any],
) -> BuildingRoom:
    """Update room attributes (number, bed count/sharing, AC type, rent)."""
    room = get_room_detail_use_case(property_id=property_id, room_id=room_id, owner_mobile=owner_mobile)
    with transaction.atomic():
        return RoomRepository.update_room(room=room, data=data)


def delete_room_use_case(
    property_id: Optional[str],
    room_id: str,
    owner_mobile: str,
) -> None:
    """Delete room and update property layout."""
    room = get_room_detail_use_case(property_id=property_id, room_id=room_id, owner_mobile=owner_mobile)
    with transaction.atomic():
        RoomRepository.delete_room(room)


def batch_room_operations_use_case(
    property_id: str,
    owner_mobile: str,
    data: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Handle bulk room selection operations:
    - action: 'update' (default): bulk update sharing/beds and AC type for selected rooms.
    - action: 'delete': bulk delete selected rooms.
    - action: 'create': bulk create rooms on a floor.
    """
    property_obj = _resolve_property(property_id=property_id, owner_mobile=owner_mobile)
    action = str(data.get("action") or "update").lower()
    room_ids = data.get("roomIds") or data.get("room_ids") or data.get("selectedRoomIds") or []

    if action == "delete":
        if not room_ids:
            raise ValidationError(message="No room IDs provided for bulk deletion.")
        count = RoomRepository.batch_delete_rooms(property_obj=property_obj, room_ids=room_ids)
        return {
            "action": "delete",
            "affectedCount": count,
            "message": f"Successfully deleted {count} room(s).",
        }

    if action == "create":
        rooms_list = data.get("rooms") or []
        if not rooms_list:
            raise ValidationError(message="No rooms provided for bulk creation.")
        floor_id = data.get("floorId") or data.get("floor_id")
        floor_obj = property_obj.building_floors.filter(id=floor_id).first() if floor_id else property_obj.building_floors.first()
        if not floor_obj:
            floor_obj = BuildingFloor.objects.create(property=property_obj, name="Floor 1", floor_number=1)

        created_rooms = []
        with transaction.atomic():
            for rm_data in rooms_list:
                rm = RoomRepository.create_room(floor=floor_obj, data=rm_data)
                created_rooms.append(rm)

        return {
            "action": "create",
            "affectedCount": len(created_rooms),
            "message": f"Successfully created {len(created_rooms)} room(s).",
        }

    if not room_ids:
        raise ValidationError(message="No room IDs provided for bulk update.")

    count = RoomRepository.batch_update_rooms(
        property_obj=property_obj,
        room_ids=room_ids,
        data=data,
    )
    return {
        "action": "update",
        "affectedCount": count,
        "message": f"Successfully updated {count} room(s).",
    }

