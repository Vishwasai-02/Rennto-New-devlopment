"""Room repository for database persistence and layout synchronization."""
from __future__ import annotations

import uuid
from typing import Any, Dict, List, Optional
from django.db import transaction
from django.db.models import Q, QuerySet

from apps.properties.models import BuildingFloor, BuildingRoom, Property


def normalize_room_payload(
    raw: Dict[str, Any],
    default_price: float = 0.0,
    default_number: str = "101",
    ac_extra_charge: float = 0.0,
) -> Dict[str, Any]:
    """Parse and normalize room input fields across different frontend conventions."""
    number = (
        raw.get("number")
        or raw.get("roomNumber")
        or raw.get("roomNo")
        or raw.get("room_number")
        or raw.get("label")
        or default_number
    )

    raw_sharing = raw.get("sharing") or raw.get("sharingType") or raw.get("roomType") or ""
    raw_beds = raw.get("bedCount") or raw.get("beds") or raw.get("sharingCount")
    bed_count = 1
    if raw_beds is not None:
        if isinstance(raw_beds, list):
            bed_count = max(1, len(raw_beds))
        else:
            try:
                bed_count = max(1, int(raw_beds))
            except (ValueError, TypeError):
                bed_count = 1
    elif raw_sharing:
        digits = "".join(filter(str.isdigit, str(raw_sharing)))
        bed_count = max(1, int(digits)) if digits else 1

    sharing_label = (
        str(raw_sharing)
        if raw_sharing and "sharing" in str(raw_sharing).lower()
        else f"{bed_count} Sharing"
    )

    ac_val = raw.get("ac_type") or raw.get("acType") or raw.get("ac") or raw.get("type")
    is_ac_bool = raw.get("is_ac") or raw.get("isAc")

    if is_ac_bool is True:
        ac_type = BuildingRoom.ACType.AC
        is_ac = True
    elif is_ac_bool is False:
        ac_type = BuildingRoom.ACType.NON_AC
        is_ac = False
    elif ac_val is not None:
        normalized = str(ac_val).strip().upper()
        if normalized in ("AC", "TRUE", "1", "YES"):
            ac_type = BuildingRoom.ACType.AC
            is_ac = True
        else:
            ac_type = BuildingRoom.ACType.NON_AC
            is_ac = False
    else:
        ac_type = BuildingRoom.ACType.NON_AC
        is_ac = False

    raw_price = raw.get("price") or raw.get("rent") or raw.get("cost") or raw.get("amount")
    if raw_price is not None:
        try:
            base_rent = float(raw_price)
        except (ValueError, TypeError):
            base_rent = default_price
    else:
        base_rent = default_price

    effective_rent = base_rent + (float(ac_extra_charge) if is_ac else 0.0)

    return {
        "number": str(number).strip(),
        "sharing": sharing_label,
        "bed_count": bed_count,
        "ac_type": ac_type,
        "is_ac": is_ac,
        "rent": effective_rent,
    }


class RoomRepository:
    """Repository handling CRUD, filtering, and layout_data synchronization for BuildingRoom."""

    @staticmethod
    def sync_property_layout(property_obj: Property) -> None:
        """Regenerate layout_data JSON array on Property from DB BuildingFloor/BuildingRoom rows."""
        floors_qs = property_obj.building_floors.prefetch_related("floor_rooms").order_by("floor_number")
        new_layout = []
        for fl in floors_qs:
            rooms_list = []
            for rm in fl.floor_rooms.all():
                rooms_list.append({
                    "id": str(rm.id),
                    "number": rm.number,
                    "roomNumber": rm.number,
                    "roomNo": rm.number,
                    "sharing": rm.sharing,
                    "sharingType": rm.sharing,
                    "bedCount": rm.bed_count,
                    "beds": [f"Bed {b + 1}" for b in range(max(1, rm.bed_count))],
                    "acType": rm.ac_type,
                    "isAc": rm.is_ac,
                    "price": float(rm.rent) if rm.rent is not None else float(property_obj.basic_rent or 0.0),
                    "rent": float(rm.rent) if rm.rent is not None else float(property_obj.basic_rent or 0.0),
                })
            new_layout.append({
                "id": str(fl.id),
                "name": fl.name,
                "floorName": fl.name,
                "floorNumber": fl.floor_number,
                "rooms": rooms_list,
            })
        property_obj.layout_data = new_layout
        property_obj.total_floors = len(new_layout)
        property_obj.save(update_fields=["layout_data", "total_floors", "updated_at"])

    @staticmethod
    def list_rooms(
        property_obj: Property,
        floor_id: Optional[str] = None,
        ac_type: Optional[str] = None,
    ) -> QuerySet[BuildingRoom]:
        qs = BuildingRoom.objects.filter(floor__property=property_obj).select_related("floor")
        if floor_id:
            try:
                u_id = uuid.UUID(str(floor_id))
                qs = qs.filter(Q(floor_id=u_id) | Q(floor__floor_number=int(floor_id) if str(floor_id).isdigit() else -1))
            except (ValueError, TypeError):
                if str(floor_id).isdigit():
                    qs = qs.filter(floor__floor_number=int(floor_id))
                else:
                    qs = qs.filter(floor__name__iexact=str(floor_id))
        if ac_type:
            norm_ac = str(ac_type).strip().upper()
            if norm_ac in ("AC", "TRUE", "1", "YES"):
                qs = qs.filter(ac_type=BuildingRoom.ACType.AC)
            else:
                qs = qs.filter(ac_type=BuildingRoom.ACType.NON_AC)
        return qs.order_by("floor__floor_number", "number")

    @staticmethod
    def get_room(room_id: str | uuid.UUID, property_obj: Optional[Property] = None) -> Optional[BuildingRoom]:
        qs = BuildingRoom.objects.select_related("floor__property")
        if property_obj:
            qs = qs.filter(floor__property=property_obj)
        try:
            u_id = uuid.UUID(str(room_id)) if not isinstance(room_id, uuid.UUID) else room_id
            room = qs.filter(id=u_id).first()
            if room:
                return room
        except (ValueError, AttributeError, TypeError):
            pass
        return qs.filter(number=str(room_id)).first()

    @staticmethod
    def get_by_id(room_id: str | uuid.UUID) -> Optional[BuildingRoom]:
        return RoomRepository.get_room(room_id)

    @staticmethod
    def create_room(floor: BuildingFloor, data: Dict[str, Any], **extra: Any) -> BuildingRoom:
        prop = floor.property
        default_price = float(prop.basic_rent or 0.0)
        ac_extra = float(prop.ac_extra_charge or 0.0)
        merged = {**data, **extra}
        normalized = normalize_room_payload(
            merged,
            default_price=default_price,
            default_number="101",
            ac_extra_charge=ac_extra,
        )
        room = BuildingRoom.objects.create(
            floor=floor,
            number=normalized["number"],
            sharing=normalized["sharing"],
            bed_count=normalized["bed_count"],
            ac_type=normalized["ac_type"],
            is_ac=normalized["is_ac"],
            rent=normalized["rent"],
        )
        RoomRepository.sync_property_layout(prop)
        return room

    @staticmethod
    def update_room(room: BuildingRoom, data: Dict[str, Any]) -> BuildingRoom:
        update_fields = ["updated_at"]
        if "number" in data and data["number"]:
            room.number = str(data["number"]).strip()
            update_fields.append("number")

        if "bedCount" in data or "bed_count" in data or "beds" in data:
            bc = data.get("bedCount") or data.get("bed_count") or data.get("beds")
            try:
                room.bed_count = max(1, int(bc))
                update_fields.append("bed_count")
                if "sharing" not in data and "sharingType" not in data:
                    room.sharing = f"{room.bed_count} Sharing"
                    update_fields.append("sharing")
            except (ValueError, TypeError):
                pass

        if "sharing" in data or "sharingType" in data:
            room.sharing = str(data.get("sharing") or data.get("sharingType"))
            update_fields.append("sharing")
            digits = "".join(filter(str.isdigit, room.sharing))
            if digits:
                room.bed_count = max(1, int(digits))
                update_fields.append("bed_count")

        ac_val = data.get("acType") or data.get("ac_type")
        is_ac_val = data.get("isAc") or data.get("is_ac")
        if is_ac_val is not None:
            room.is_ac = bool(is_ac_val)
            room.ac_type = BuildingRoom.ACType.AC if room.is_ac else BuildingRoom.ACType.NON_AC
            update_fields.extend(["is_ac", "ac_type"])
        elif ac_val is not None:
            norm_ac = str(ac_val).strip().upper()
            room.is_ac = norm_ac in ("AC", "TRUE", "1", "YES")
            room.ac_type = BuildingRoom.ACType.AC if room.is_ac else BuildingRoom.ACType.NON_AC
            update_fields.extend(["is_ac", "ac_type"])

        rent_val = data.get("rent") or data.get("price")
        if rent_val is not None:
            try:
                room.rent = float(rent_val)
                update_fields.append("rent")
            except (ValueError, TypeError):
                pass

        room.save(update_fields=list(set(update_fields)))
        RoomRepository.sync_property_layout(room.floor.property)
        return room

    @staticmethod
    def delete_room(room: BuildingRoom) -> None:
        prop = room.floor.property
        room.delete()
        RoomRepository.sync_property_layout(prop)

    @staticmethod
    def batch_update_rooms(
        property_obj: Property,
        room_ids: List[str | uuid.UUID],
        data: Dict[str, Any],
    ) -> int:
        parsed_uuids = []
        for r_id in room_ids:
            try:
                parsed_uuids.append(uuid.UUID(str(r_id)) if not isinstance(r_id, uuid.UUID) else r_id)
            except (ValueError, AttributeError, TypeError):
                pass

        if not parsed_uuids:
            return 0

        qs = BuildingRoom.objects.filter(floor__property=property_obj, id__in=parsed_uuids)
        field_updates: Dict[str, Any] = {}

        ac_val = data.get("acType") or data.get("ac_type")
        is_ac_val = data.get("isAc") or data.get("is_ac")
        if is_ac_val is not None:
            field_updates["is_ac"] = bool(is_ac_val)
            field_updates["ac_type"] = BuildingRoom.ACType.AC if is_ac_val else BuildingRoom.ACType.NON_AC
        elif ac_val is not None:
            norm = str(ac_val).strip().upper()
            is_ac = norm in ("AC", "TRUE", "1", "YES")
            field_updates["is_ac"] = is_ac
            field_updates["ac_type"] = BuildingRoom.ACType.AC if is_ac else BuildingRoom.ACType.NON_AC

        if "bedCount" in data or "bed_count" in data:
            bc = data.get("bedCount") or data.get("bed_count")
            try:
                bc_int = max(1, int(bc))
                field_updates["bed_count"] = bc_int
                if "sharing" not in data:
                    field_updates["sharing"] = f"{bc_int} Sharing"
            except (ValueError, TypeError):
                pass

        if "sharing" in data or "sharingType" in data:
            sh = str(data.get("sharing") or data.get("sharingType"))
            field_updates["sharing"] = sh
            digits = "".join(filter(str.isdigit, sh))
            if digits:
                field_updates["bed_count"] = max(1, int(digits))

        if "rent" in data and data["rent"] is not None:
            try:
                field_updates["rent"] = float(data["rent"])
            except (ValueError, TypeError):
                pass

        updated_count = qs.update(**field_updates)
        RoomRepository.sync_property_layout(property_obj)
        return updated_count

    @staticmethod
    def batch_delete_rooms(property_obj: Property, room_ids: List[str | uuid.UUID]) -> int:
        parsed_uuids = []
        for r_id in room_ids:
            try:
                parsed_uuids.append(uuid.UUID(str(r_id)) if not isinstance(r_id, uuid.UUID) else r_id)
            except (ValueError, AttributeError, TypeError):
                pass

        if not parsed_uuids:
            return 0

        deleted_count, _ = BuildingRoom.objects.filter(floor__property=property_obj, id__in=parsed_uuids).delete()
        RoomRepository.sync_property_layout(property_obj)
        return deleted_count


class FloorRepository:
    """Repository handling CRUD and queries for BuildingFloor."""

    @staticmethod
    def get_by_id(floor_id: str | uuid.UUID) -> Optional[BuildingFloor]:
        try:
            u_id = uuid.UUID(str(floor_id)) if not isinstance(floor_id, uuid.UUID) else floor_id
            return (
                BuildingFloor.objects.select_related("property")
                .prefetch_related("floor_rooms")
                .filter(id=u_id)
                .first()
            )
        except (ValueError, AttributeError, TypeError):
            return None

    @staticmethod
    def get_floors_by_property(property_id: str | uuid.UUID) -> QuerySet[BuildingFloor]:
        return BuildingFloor.objects.filter(
            property_id=property_id
        ).prefetch_related("floor_rooms").order_by("floor_number")

    @staticmethod
    def create_floor(
        property_obj: Property,
        name: str,
        floor_number: int = 0,
    ) -> BuildingFloor:
        return BuildingFloor.objects.create(
            property=property_obj,
            name=name,
            floor_number=floor_number,
        )
