"""Repository for Property aggregate root and nested floors/rooms."""
from __future__ import annotations

import uuid
from typing import Any, Dict, List, Optional
from django.db import transaction
from django.db.models import QuerySet

from apps.owners.models import Owner
from apps.properties.models import BuildingFloor, BuildingRoom, Property
from apps.properties.room_repositories import normalize_room_payload


class PropertyRepository:
    """Data access layer for Property domain aggregate."""

    @staticmethod
    def get_by_id(property_id: str, owner_mobile: Optional[str] = None) -> Optional[Property]:
        qs = Property.objects.select_related("owner").prefetch_related("building_floors__floor_rooms")
        if owner_mobile:
            qs = qs.filter(owner_id=owner_mobile)
        try:
            val = uuid.UUID(str(property_id))
            res = qs.filter(id=val).first()
            if res:
                return res
        except (ValueError, AttributeError, TypeError):
            pass
        return qs.filter(property_code=property_id).first()

    @staticmethod
    def get_by_code(property_code: str, owner_mobile: Optional[str] = None) -> Optional[Property]:
        qs = Property.objects.select_related("owner").prefetch_related("building_floors__floor_rooms")
        if owner_mobile:
            qs = qs.filter(owner_id=owner_mobile)
        return qs.filter(property_code=property_code).first()

    @staticmethod
    def create_property(
        owner: Owner,
        property_code: str,
        name: str,
        property_type: str = Property.PropertyType.HOSTEL,
        stay_type: str = "Hostel",
        stay_category: str = "Boys",
        status: str = Property.Status.DRAFT,
        location_name: str = "",
        address: Optional[Dict[str, Any]] = None,
        location: Optional[Dict[str, Any]] = None,
        basic_rent: float = 0.0,
        security_deposit: float = 0.0,
        ac_extra_charge: float = 0.0,
        facilities: Optional[List[str]] = None,
        cover_image: str = "",
        gallery_images: Optional[List[str]] = None,
        total_floors: int = 0,
        layout_data: Optional[List[Dict[str, Any]]] = None,
    ) -> Property:
        addr = address or {}
        loc = location or {}

        property_obj = Property.objects.create(
            owner=owner,
            property_code=property_code,
            name=name,
            property_type=property_type,
            stay_type=stay_type or "Hostel",
            stay_category=stay_category or "Boys",
            status=status,
            location_name=location_name or loc.get("location_name", "") or addr.get("line1", ""),
            address_line1=addr.get("line1", ""),
            address_line2=addr.get("line2", ""),
            city=addr.get("city", "") or loc.get("city", ""),
            state=addr.get("state", ""),
            country=addr.get("country", "India"),
            postal_code=addr.get("postal_code", ""),
            latitude=loc.get("latitude"),
            longitude=loc.get("longitude"),
            basic_rent=basic_rent,
            security_deposit=security_deposit,
            ac_extra_charge=ac_extra_charge,
            facilities=facilities or [],
            cover_image=cover_image,
            gallery_images=gallery_images or [],
            total_floors=total_floors,
            layout_data=layout_data or [],
        )

        if layout_data:
            PropertyRepository.sync_building_floors_and_rooms(property_obj, layout_data)

        return property_obj

    @staticmethod
    def sync_building_floors_and_rooms(
        property_obj: Property,
        floors_data: List[Dict[str, Any]],
    ) -> None:
        """
        Synchronize building floors and rooms relational tables from layout_data JSON.
        Ensures RoomRepository and BuildingRoom records are kept in lock-step with layout JSON.
        """
        with transaction.atomic():
            property_obj.building_floors.all().delete()

            default_price = float(property_obj.basic_rent or 0.0)
            ac_extra = float(property_obj.ac_extra_charge or 0.0)

            for idx, floor_item in enumerate(floors_data):
                floor_name = (
                    floor_item.get("name")
                    or floor_item.get("floor_name")
                    or floor_item.get("floorName")
                    or f"Floor {idx}"
                )
                raw_rooms = floor_item.get("rooms") or []

                floor_obj = BuildingFloor.objects.create(
                    property=property_obj,
                    name=floor_name,
                    floor_number=idx,
                )

                room_objs: List[BuildingRoom] = []
                for room_item in raw_rooms:
                    normalized = normalize_room_payload(
                        room_item,
                        default_price=default_price,
                        default_number=f"{idx}01",
                        ac_extra_charge=ac_extra,
                    )
                    room_objs.append(
                        BuildingRoom(
                            floor=floor_obj,
                            number=normalized["number"],
                            sharing=normalized["sharing"],
                            bed_count=normalized["bed_count"],
                            ac_type=normalized["ac_type"],
                            is_ac=normalized["is_ac"],
                            rent=normalized["rent"],
                        )
                    )

                if room_objs:
                    BuildingRoom.objects.bulk_create(room_objs)

    @staticmethod
    def update_property(property_obj: Property, update_payload: Dict[str, Any]) -> Property:
        fields = ["updated_at"]

        if "name" in update_payload and update_payload["name"] is not None:
            property_obj.name = update_payload["name"]
            fields.append("name")

        if "property_type" in update_payload and update_payload["property_type"] is not None:
            property_obj.property_type = update_payload["property_type"]
            fields.append("property_type")

        if "stay_type" in update_payload and update_payload["stay_type"] is not None:
            property_obj.stay_type = update_payload["stay_type"]
            fields.append("stay_type")

        if "stay_category" in update_payload and update_payload["stay_category"] is not None:
            property_obj.stay_category = update_payload["stay_category"]
            fields.append("stay_category")

        if "location_name" in update_payload and update_payload["location_name"] is not None:
            property_obj.location_name = update_payload["location_name"]
            fields.append("location_name")

        if "address" in update_payload and isinstance(update_payload["address"], dict):
            addr = update_payload["address"]
            if "line1" in addr:
                property_obj.address_line1 = addr["line1"]
                fields.append("address_line1")
            if "line2" in addr:
                property_obj.address_line2 = addr["line2"]
                fields.append("address_line2")
            if "city" in addr:
                property_obj.city = addr["city"]
                fields.append("city")
            if "state" in addr:
                property_obj.state = addr["state"]
                fields.append("state")
            if "postal_code" in addr:
                property_obj.postal_code = addr["postal_code"]
                fields.append("postal_code")

        if "basic_rent" in update_payload and update_payload["basic_rent"] is not None:
            property_obj.basic_rent = update_payload["basic_rent"]
            fields.append("basic_rent")

        if "security_deposit" in update_payload and update_payload["security_deposit"] is not None:
            property_obj.security_deposit = update_payload["security_deposit"]
            fields.append("security_deposit")

        if "ac_extra_charge" in update_payload and update_payload["ac_extra_charge"] is not None:
            property_obj.ac_extra_charge = update_payload["ac_extra_charge"]
            fields.append("ac_extra_charge")

        if "facilities" in update_payload and update_payload["facilities"] is not None:
            property_obj.facilities = update_payload["facilities"]
            fields.append("facilities")

        if "cover_image" in update_payload and update_payload["cover_image"] is not None:
            property_obj.cover_image = update_payload["cover_image"]
            fields.append("cover_image")

        if "gallery_images" in update_payload and update_payload["gallery_images"] is not None:
            property_obj.gallery_images = update_payload["gallery_images"]
            fields.append("gallery_images")

        if "layout_data" in update_payload and update_payload["layout_data"] is not None:
            from apps.tenants.application.allocation_sync import sync_tenant_allocations_from_floors
            property_obj.layout_data = update_payload["layout_data"]
            property_obj.total_floors = len(update_payload["layout_data"])
            fields.extend(["layout_data", "total_floors"])
            PropertyRepository.sync_building_floors_and_rooms(property_obj, update_payload["layout_data"])
            sync_tenant_allocations_from_floors(property_obj, update_payload["layout_data"])

        if "status" in update_payload and update_payload["status"] is not None:
            property_obj.status = update_payload["status"]
            fields.append("status")

        property_obj.save(update_fields=list(set(fields)))
        return property_obj

    @staticmethod
    def list_by_owner(
        owner_mobile: str,
        status: Optional[str] = None,
        property_type: Optional[str] = None,
        city: Optional[str] = None,
        sort_by: str = "created_at",
        order: str = "desc",
    ) -> QuerySet[Property]:
        from shared.utils import normalize_mobile
        clean_mobile = normalize_mobile(owner_mobile)
        digits = "".join(filter(str.isdigit, str(clean_mobile)))[-10:]

        from django.db.models import Prefetch, Q
        from apps.tenants.models import TenantJoiningRequest
        q_filter = Q(owner_id=clean_mobile) | Q(owner__mobile_number=clean_mobile)
        if digits:
            q_filter |= Q(owner__mobile_number__endswith=digits)

        qs = (
            Property.objects.filter(q_filter)
            .select_related("owner")
            .prefetch_related(
                "building_floors__floor_rooms",
                Prefetch(
                    "joining_requests",
                    queryset=TenantJoiningRequest.objects.filter(status="Approved")
                    .select_related("tenant")
                    .order_by("-updated_at", "-created_at"),
                    to_attr="_prefetched_approved_requests",
                ),
            )
        )

        if status:
            qs = qs.filter(status=status.upper())
        if property_type:
            qs = qs.filter(property_type=property_type.upper())
        if city:
            qs = qs.filter(city__iexact=city.strip())

        allowed_sort_fields = {"created_at", "name", "city", "basic_rent", "updated_at"}
        safe_sort = sort_by if sort_by in allowed_sort_fields else "created_at"
        prefix = "-" if order.lower() == "desc" else ""
        return qs.order_by(f"{prefix}{safe_sort}")

    @staticmethod
    def delete(property_obj: Property) -> None:
        property_obj.delete()
