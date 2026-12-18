"""Synchronize Tenant and TenantJoiningRequest allocations from property floor/room layout data."""
from typing import Any, Dict, List

from apps.tenants.infrastructure.models import Tenant, TenantJoiningRequest


def _extract_allocations_by_phone(floors_data: List[Dict[str, Any]]) -> Dict[str, Dict[str, str]]:
    """Extract {last_10_phone: {floor, room_number, bed_number}} from layout_data floors."""
    allocations: Dict[str, Dict[str, str]] = {}
    if not isinstance(floors_data, list):
        return allocations

    for floor_item in floors_data:
        if not isinstance(floor_item, dict):
            continue
        floor_label = str(
            floor_item.get("name")
            or floor_item.get("floorName")
            or floor_item.get("label")
            or floor_item.get("floorNumber")
            or floor_item.get("floorNo")
            or ""
        ).strip()

        for room_item in floor_item.get("rooms") or []:
            if not isinstance(room_item, dict):
                continue
            room_no = str(
                room_item.get("roomNumber")
                or room_item.get("roomNo")
                or room_item.get("number")
                or room_item.get("label")
                or ""
            ).strip()

            for tenant_entry in room_item.get("tenants") or []:
                if not isinstance(tenant_entry, dict):
                    continue
                raw_phone = (
                    tenant_entry.get("phone")
                    or tenant_entry.get("mobile")
                    or tenant_entry.get("mobile_number")
                    or ""
                )
                phone_digits = "".join(filter(str.isdigit, str(raw_phone)))[-10:]
                if not phone_digits:
                    continue

                raw_bed = (
                    tenant_entry.get("bed")
                    or tenant_entry.get("bedNumber")
                    or tenant_entry.get("bed_number")
                    or ""
                )
                bed_str = str(raw_bed).strip()
                allocations[phone_digits] = {
                    "floor": floor_label,
                    "room_number": room_no,
                    "bed_number": bed_str,
                }

    return allocations


def remove_tenant_from_property_layout(property_obj: Any, tenant: Tenant) -> bool:
    """
    Remove a vacated tenant's entry from property.layout_data so subsequent
    floor/layout syncs do not re-attach the vacated stay to the tenant.
    Returns True if layout_data was modified and saved.
    """
    if not property_obj or not tenant:
        return False

    target_digits = "".join(filter(str.isdigit, str(getattr(tenant, "mobile_number", "") or "")))[-10:]
    if not target_digits:
        return False

    layout = getattr(property_obj, "layout_data", None)
    if not isinstance(layout, list) or not layout:
        return False

    changed = False
    updated_layout: List[Dict[str, Any]] = []
    for floor_item in layout:
        if not isinstance(floor_item, dict):
            updated_layout.append(floor_item)
            continue

        new_floor = dict(floor_item)
        rooms = floor_item.get("rooms")
        if isinstance(rooms, list):
            new_rooms: List[Dict[str, Any]] = []
            for room_item in rooms:
                if not isinstance(room_item, dict):
                    new_rooms.append(room_item)
                    continue
                new_room = dict(room_item)
                tenants_list = room_item.get("tenants")
                if isinstance(tenants_list, list):
                    filtered_tenants = []
                    for tenant_entry in tenants_list:
                        if not isinstance(tenant_entry, dict):
                            filtered_tenants.append(tenant_entry)
                            continue
                        raw_phone = (
                            tenant_entry.get("phone")
                            or tenant_entry.get("mobile")
                            or tenant_entry.get("mobile_number")
                            or ""
                        )
                        entry_digits = "".join(filter(str.isdigit, str(raw_phone)))[-10:]
                        if entry_digits and entry_digits == target_digits:
                            changed = True
                            continue
                        filtered_tenants.append(tenant_entry)
                    new_room["tenants"] = filtered_tenants
                new_rooms.append(new_room)
            new_floor["rooms"] = new_rooms
        updated_layout.append(new_floor)

    if changed:
        property_obj.layout_data = updated_layout
        property_obj.save(update_fields=["layout_data", "updated_at"])

    return changed


def sync_tenant_allocations_from_floors(
    property_obj: Any,
    floors_data: List[Dict[str, Any]],
) -> None:
    """
    Keep Tenant.current_room/current_bed and active Approved TenantJoiningRequest
    in sync whenever an owner updates property layout_data / floors.
    """
    allocations = _extract_allocations_by_phone(floors_data)
    prop_name = str(getattr(property_obj, "name", "") or "").strip()

    for phone_digits, alloc in allocations.items():
        tenant = Tenant.objects.filter(
            mobile_number__endswith=phone_digits,
            is_deleted=False,
        ).first()
        if not tenant:
            continue

        tenant_updates: List[str] = []
        if prop_name and tenant.current_property_name != prop_name:
            tenant.current_property_name = prop_name
            tenant_updates.append("current_property_name")
        if alloc["room_number"] and tenant.current_room != alloc["room_number"]:
            tenant.current_room = alloc["room_number"]
            tenant_updates.append("current_room")
        if alloc["bed_number"] and tenant.current_bed != alloc["bed_number"]:
            tenant.current_bed = alloc["bed_number"]
            tenant_updates.append("current_bed")

        if tenant_updates:
            tenant_updates.append("updated_at")
            tenant.save(update_fields=tenant_updates)

        active_req = (
            TenantJoiningRequest.objects.filter(
                tenant=tenant,
                property=property_obj,
                status=TenantJoiningRequest.Status.APPROVED,
            )
            .order_by("-updated_at", "-created_at")
            .first()
        )
        if not active_req:
            continue

        # Supersede any older Approved joining requests for the same tenant & property
        TenantJoiningRequest.objects.filter(
            tenant=tenant,
            property=property_obj,
            status=TenantJoiningRequest.Status.APPROVED,
        ).exclude(id=active_req.id).update(status=TenantJoiningRequest.Status.WITHDRAWN)

        req_updates: List[str] = []
        if alloc["floor"] and active_req.floor != alloc["floor"]:
            active_req.floor = alloc["floor"]
            req_updates.append("floor")
        if alloc["room_number"] and active_req.room_number != alloc["room_number"]:
            active_req.room_number = alloc["room_number"]
            req_updates.append("room_number")
        if alloc["bed_number"] and active_req.bed_number != alloc["bed_number"]:
            active_req.bed_number = alloc["bed_number"]
            req_updates.append("bed_number")

        if req_updates:
            req_updates.append("updated_at")
            active_req.save(update_fields=req_updates)

    # NOTE: Do NOT automatically delete Approved TenantJoiningRequest rows or clear
    # tenant stay fields when a tenant is missing from floors_data. Manually-added
    # existing tenants may not yet appear in layout_data during a floor sync and
    # must stay active in their current hostel until explicitly vacated.
