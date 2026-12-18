"""Application use cases for Tenant stay requests (Room Change and Vacate Notice)."""
from __future__ import annotations

import json
from typing import Any, Dict, Optional, Tuple

from django.db import transaction
from django.db.models import QuerySet
from django.utils import timezone

from apps.bookings.application.joining_requests import (
    _normalize_room_token,
    _normalize_sharing_label,
    _resolve_allotted_room_meta,
    get_tenant_active_stay_use_case,
)
from apps.tenants.application.issues import (
    _first_str,
    _owner_scope_q,
    _resolve_owner,
    _resolve_stay_target,
    _resolve_tenant,
)
from apps.tenants.models import Tenant, TenantIssue, TenantJoiningRequest
from shared.exceptions import AuthorizationError, ResourceNotFoundError, ValidationError

STAY_REQ_CATEGORY_PREFIX = "STAY_REQ::"
STAY_META_PREFIX = "STAY_META::"
VALID_REQUEST_TYPES = ("Room Change", "Vacate Notice")


def encode_stay_request_description(meta: Dict[str, Any], reason: str) -> str:
    """Encode structured stay request metadata alongside the human-readable reason."""
    clean_reason = str(reason or "").strip()
    meta_json = json.dumps(meta, ensure_ascii=False, separators=(",", ":"))
    return f"{STAY_META_PREFIX}{meta_json}\n{clean_reason}"


def decode_stay_request_description(raw_desc: str) -> Tuple[Dict[str, Any], str]:
    """Extract structured stay metadata and display reason from TenantIssue.description."""
    text = str(raw_desc or "")
    if not text.startswith(STAY_META_PREFIX):
        return {}, text.strip()
    first_nl = text.find("\n")
    json_part = text[len(STAY_META_PREFIX) : (first_nl if first_nl >= 0 else None)]
    reason_part = text[first_nl + 1 :] if first_nl >= 0 else ""
    try:
        parsed = json.loads(json_part)
        return (parsed if isinstance(parsed, dict) else {}), reason_part.strip()
    except (ValueError, TypeError):
        return {}, text.strip()


def _digits_token(val: Any) -> str:
    return "".join(filter(str.isdigit, str(val or "")))


def _is_vacate_date_reached(raw_date: Any) -> bool:
    """Return True when vacate effective date is blank, unparseable, or today/earlier."""
    text = str(raw_date or "").strip()
    if not text:
        return True
    from datetime import datetime

    today = timezone.localdate()
    prefix = text[:10]
    try:
        target = datetime.strptime(prefix, "%Y-%m-%d").date()
        return target <= today
    except (ValueError, TypeError):
        return True


def _is_target_bed_occupied(
    property_obj: Any,
    target_floor: str,
    target_room: str,
    target_bed: str,
) -> bool:
    """Return True if another approved joining request already occupies the requested bed."""
    room_token = _normalize_room_token(target_room)
    bed_token = _normalize_room_token(target_bed)
    bed_digits = _digits_token(target_bed)
    if not room_token or not bed_token:
        return False

    occupants = TenantJoiningRequest.objects.filter(
        property=property_obj,
        status=TenantJoiningRequest.Status.APPROVED,
    )
    floor_token = _normalize_room_token(target_floor)
    floor_digits = _digits_token(target_floor)

    for occ in occupants:
        if _normalize_room_token(occ.room_number) != room_token:
            continue
        if floor_token:
            occ_fl = _normalize_room_token(occ.floor)
            occ_fl_digits = _digits_token(occ.floor)
            if occ_fl and occ_fl != floor_token and (not floor_digits or floor_digits != occ_fl_digits):
                continue
        occ_bed_token = _normalize_room_token(occ.bed_number)
        occ_bed_digits = _digits_token(occ.bed_number)
        if occ_bed_token == bed_token or (bed_digits and occ_bed_digits == bed_digits):
            return True

    layout = getattr(property_obj, "layout_data", None)
    if isinstance(layout, list):
        for fl in layout:
            if not isinstance(fl, dict):
                continue
            fl_name = _normalize_room_token(fl.get("name") or fl.get("floorName") or fl.get("label"))
            fl_num_digits = _digits_token(fl.get("floorNumber") if fl.get("floorNumber") is not None else fl.get("floorNo"))
            if floor_token and fl_name and fl_name != floor_token and (not floor_digits or floor_digits != fl_num_digits):
                continue
            for rm in fl.get("rooms") or fl.get("floor_rooms") or []:
                if not isinstance(rm, dict):
                    continue
                rm_token = _normalize_room_token(rm.get("roomNumber") or rm.get("roomNo") or rm.get("number") or rm.get("label"))
                if rm_token != room_token:
                    continue
                for tenant_occ in rm.get("tenants") or []:
                    if not isinstance(tenant_occ, dict):
                        continue
                    occ_bed = _normalize_room_token(tenant_occ.get("bed") or tenant_occ.get("bedNumber") or tenant_occ.get("bedNo"))
                    occ_digits = _digits_token(tenant_occ.get("bed") or tenant_occ.get("bedNumber") or tenant_occ.get("bedNo"))
                    if occ_bed == bed_token or (bed_digits and occ_digits == bed_digits):
                        return True

    return False


def create_tenant_stay_request_use_case(user: Any, data: Dict[str, Any]) -> TenantIssue:
    """Create a Room Change or Vacate Notice request routed to the joined hostel's owner."""
    req_type = _first_str(data.get("requestType"), data.get("type"))
    if req_type not in VALID_REQUEST_TYPES:
        raise ValidationError("Request type must be 'Room Change' or 'Vacate Notice'.")

    reason = _first_str(data.get("reason"), data.get("description"))
    if not reason:
        raise ValidationError("Reason or note to owner is required.")

    tenant = _resolve_tenant(user)
    prop, owner, curr_room, curr_floor, curr_bed = _resolve_stay_target(
        user=user,
        tenant=tenant,
        requested_property_id=data.get("propertyId") or data.get("property_id"),
    )
    active_stay = get_tenant_active_stay_use_case(user)
    curr_sharing = _normalize_sharing_label(
        getattr(active_stay, "sharing", "") if active_stay else ""
    )

    effective_date = _first_str(data.get("effectiveDate"), data.get("effective_date"))
    effective_time = _first_str(
        data.get("effectiveTime"),
        data.get("effective_time"),
        data.get("vacatedTime"),
        data.get("vacated_time"),
    )
    req_floor = _first_str(data.get("requestedFloor"), data.get("requested_floor"))
    req_room = _first_str(data.get("requestedRoom"), data.get("requested_room"))
    req_bed = _first_str(data.get("requestedBed"), data.get("requested_bed"))
    req_sharing = _normalize_sharing_label(
        _first_str(data.get("preferredSharing"), data.get("requestedSharing"))
    )
    room_ac_type = _first_str(data.get("roomAcType"), data.get("room_ac_type"))
    req_rent: Optional[float] = None

    if req_type == "Room Change":
        if not req_floor:
            raise ValidationError("Target floor is required for room change.")
        if not req_room:
            raise ValidationError("Target room is required for room change.")
        if not req_bed:
            raise ValidationError("Target bed is required for room change.")

        if _is_target_bed_occupied(prop, req_floor, req_room, req_bed):
            raise ValidationError(
                f"Bed {req_bed} in Room {req_room} is currently occupied. Please choose an available bed."
            )

        room_meta = _resolve_allotted_room_meta(prop, req_floor, req_room)
        if room_meta.get("sharing"):
            req_sharing = room_meta["sharing"]
        if room_meta.get("ac_type"):
            room_ac_type = room_meta["ac_type"]
        if room_meta.get("rent") is not None:
            req_rent = float(room_meta["rent"])
        elif data.get("requestedRent"):
            try:
                req_rent = float(data["requestedRent"])
            except (ValueError, TypeError):
                req_rent = None

        title = f"Room Change: {req_floor} • Room {req_room} • {req_bed}"[:160]
    else:
        title = (
            f"Vacate Notice: Move out by {effective_date}"[:160]
            if effective_date
            else "Vacate Notice"
        )

    meta = {
        "requestType": req_type,
        "effectiveDate": effective_date,
        "effectiveTime": effective_time,
        "currentFloor": _first_str(data.get("currentFloor"), curr_floor),
        "currentRoom": _first_str(data.get("currentRoom"), curr_room),
        "currentBed": _first_str(data.get("currentBed"), curr_bed),
        "currentSharing": _first_str(data.get("currentSharing"), curr_sharing),
        "requestedFloor": req_floor,
        "requestedRoom": req_room,
        "requestedBed": req_bed,
        "preferredSharing": req_sharing,
        "roomAcType": room_ac_type or "Non-AC",
        "requestedRent": req_rent,
    }

    return TenantIssue.objects.create(
        tenant=tenant,
        property=prop,
        owner=owner,
        title=title,
        description=encode_stay_request_description(meta, reason),
        category=f"{STAY_REQ_CATEGORY_PREFIX}{req_type}",
        severity=TenantIssue.Severity.MEDIUM,
        status="Pending",
        floor=req_floor if req_type == "Room Change" else curr_floor,
        room_number=req_room if req_type == "Room Change" else curr_room,
        bed_number=req_bed if req_type == "Room Change" else curr_bed,
        is_read=False,
    )


def get_tenant_stay_requests_use_case(user: Any) -> QuerySet[TenantIssue]:
    """List Room Change and Vacate Notice requests raised by the authenticated tenant."""
    tenant = _resolve_tenant(user)
    return (
        TenantIssue.objects.filter(
            tenant=tenant,
            category__startswith=STAY_REQ_CATEGORY_PREFIX,
        )
        .select_related("property", "owner", "tenant")
        .order_by("-created_at")
    )


def delete_tenant_stay_request_use_case(user: Any, request_id: str) -> None:
    """Allow a tenant to withdraw their own pending stay request."""
    tenant = _resolve_tenant(user)
    req = TenantIssue.objects.filter(
        id=request_id,
        tenant=tenant,
        category__startswith=STAY_REQ_CATEGORY_PREFIX,
    ).first()
    if not req:
        raise ResourceNotFoundError("Stay request not found.")
    if str(req.status).lower() != "pending":
        raise AuthorizationError("Only pending stay requests can be withdrawn.")
    req.delete()


def get_owner_stay_requests_use_case(user: Any) -> QuerySet[TenantIssue]:
    """List Room Change and Vacate Notice requests received by the authenticated owner."""
    owner = _resolve_owner(user)
    return (
        TenantIssue.objects.filter(
            _owner_scope_q(owner, user),
            category__startswith=STAY_REQ_CATEGORY_PREFIX,
        )
        .select_related("property", "owner", "tenant")
        .distinct()
        .order_by("-created_at")
    )


def update_owner_stay_request_status_use_case(
    user: Any,
    request_id: str,
    new_status: str,
    owner_note: str = "",
    effective_date: str = "",
    effective_time: str = "",
) -> TenantIssue:
    """Owner approves/rejects a tenant stay request; on Room Change approval, updates active stay."""
    normalized_status = str(new_status or "").strip().capitalize()
    if normalized_status not in ("Pending", "Approved", "Rejected"):
        raise ValidationError("Status must be 'Pending', 'Approved', or 'Rejected'.")

    owner = _resolve_owner(user)
    req = (
        TenantIssue.objects.filter(
            _owner_scope_q(owner, user),
            id=request_id,
            category__startswith=STAY_REQ_CATEGORY_PREFIX,
        )
        .select_related("property", "owner", "tenant")
        .first()
    )
    if not req:
        raise ResourceNotFoundError("Stay request not found for this owner.")

    meta, reason_text = decode_stay_request_description(req.description)
    req_type = meta.get("requestType") or req.category.replace(STAY_REQ_CATEGORY_PREFIX, "", 1)

    with transaction.atomic():
        now = timezone.now()
        update_req_fields = ["status", "owner_note", "is_read", "resolved_at", "updated_at"]
        if effective_date:
            meta["effectiveDate"] = effective_date
        if effective_time:
            meta["effectiveTime"] = effective_time
        if (effective_date or effective_time) and "vacat" in str(req_type).lower():
            req.description = encode_stay_request_description(meta, reason_text)
            update_req_fields.append("description")

        req.status = normalized_status
        req.owner_note = owner_note or req.owner_note
        req.is_read = True
        req.resolved_at = now if normalized_status in ("Approved", "Rejected") else None
        req.save(update_fields=update_req_fields)

        if normalized_status == "Approved" and req_type == "Room Change":
            dest_floor = _first_str(meta.get("requestedFloor"), req.floor)
            dest_room = _first_str(meta.get("requestedRoom"), req.room_number)
            dest_bed = _first_str(meta.get("requestedBed"), req.bed_number)
            dest_meta = _resolve_allotted_room_meta(req.property, dest_floor, dest_room)

            active_stay = (
                TenantJoiningRequest.objects.filter(
                    tenant=req.tenant,
                    property=req.property,
                    status=TenantJoiningRequest.Status.APPROVED,
                )
                .order_by("-updated_at", "-created_at")
                .first()
            )
            if active_stay and dest_room:
                active_stay.floor = dest_floor or active_stay.floor
                active_stay.room_number = dest_room
                active_stay.bed_number = dest_bed or active_stay.bed_number
                if dest_meta.get("sharing") or meta.get("preferredSharing"):
                    active_stay.sharing = dest_meta.get("sharing") or meta.get("preferredSharing")
                if dest_meta.get("ac_type") or meta.get("roomAcType"):
                    active_stay.room_ac_type = dest_meta.get("ac_type") or meta.get("roomAcType")
                if dest_meta.get("rent"):
                    active_stay.monthly_rent = dest_meta["rent"]
                active_stay.save()

            if req.tenant and dest_room:
                req.tenant.current_room = dest_room
                req.tenant.current_bed = dest_bed or req.tenant.current_bed
                req.tenant.save(update_fields=["current_room", "current_bed", "updated_at"])

        if normalized_status == "Approved" and "vacat" in str(req_type).lower():
            from decimal import Decimal

            eff_date = _first_str(effective_date, meta.get("vacateDate"), meta.get("effectiveDate"))
            eff_time = _first_str(
                effective_time,
                meta.get("vacatedTime"),
                meta.get("effectiveTime"),
            ) or timezone.localtime(now).strftime("%I:%M %p")
            if not meta.get("effectiveTime") and eff_time:
                meta["effectiveTime"] = eff_time
                req.description = encode_stay_request_description(meta, reason_text)
                req.save(update_fields=["description", "updated_at"])

            paid_stay = None
            if req.tenant:
                stay_qs = TenantJoiningRequest.objects.filter(tenant=req.tenant)
                if req.property:
                    stay_qs = stay_qs.filter(property=req.property)
                paid_stay = stay_qs.order_by("-updated_at", "-created_at").first()

            paid_amt = Decimal(str(getattr(paid_stay, "paid_amount", 0) or 0)) if paid_stay else Decimal("0")
            has_paid_rent = bool(
                paid_stay
                and (
                    paid_amt > Decimal("0")
                    or paid_stay.payment_status
                    in (
                        TenantJoiningRequest.PaymentStatus.FULLY_PAID,
                        TenantJoiningRequest.PaymentStatus.ADVANCE_PAID,
                    )
                )
            )
            if has_paid_rent and not req.owner_note:
                req.owner_note = (
                    "Vacate request accepted. Money refund will be initiated based on how many days you stayed in the hostel."
                )
                req.save(update_fields=["owner_note", "updated_at"])

            vac_date_val = eff_date or timezone.localdate().strftime("%Y-%m-%d")
            if _is_vacate_date_reached(eff_date):
                if has_paid_rent and paid_stay and paid_stay.payment_status in (
                    TenantJoiningRequest.PaymentStatus.FULLY_PAID,
                    TenantJoiningRequest.PaymentStatus.ADVANCE_PAID,
                ):
                    paid_stay.payment_status = TenantJoiningRequest.PaymentStatus.REFUND_INITIATED
                    paid_stay.save(update_fields=["payment_status", "updated_at"])
                if req.tenant and req.property:
                    TenantJoiningRequest.objects.filter(
                        tenant=req.tenant,
                        property=req.property,
                        status=TenantJoiningRequest.Status.APPROVED,
                    ).update(
                        status=TenantJoiningRequest.Status.WITHDRAWN,
                        is_deleted=True,
                        vacated_date=vac_date_val,
                        vacated_time=eff_time,
                        vacated_at=now,
                        updated_at=now,
                    )
                elif req.tenant:
                    TenantJoiningRequest.objects.filter(
                        tenant=req.tenant,
                        status=TenantJoiningRequest.Status.APPROVED,
                    ).update(
                        status=TenantJoiningRequest.Status.WITHDRAWN,
                        is_deleted=True,
                        vacated_date=vac_date_val,
                        vacated_time=eff_time,
                        vacated_at=now,
                        updated_at=now,
                    )

                if req.tenant:
                    tenant_digits = _digits_token(req.tenant.mobile_number)[-10:]
                    if req.property and isinstance(getattr(req.property, "layout_data", None), list) and tenant_digits:
                        updated_layout = []
                        layout_changed = False
                        for floor_obj in req.property.layout_data:
                            if not isinstance(floor_obj, dict):
                                updated_layout.append(floor_obj)
                                continue
                            rooms_list = floor_obj.get("rooms")
                            if not isinstance(rooms_list, list):
                                updated_layout.append(floor_obj)
                                continue
                            new_rooms = []
                            for room_obj in rooms_list:
                                if not isinstance(room_obj, dict) or not isinstance(room_obj.get("tenants"), list):
                                    new_rooms.append(room_obj)
                                    continue
                                orig_tenants = room_obj["tenants"]
                                filtered_tenants = [
                                    t_item
                                    for t_item in orig_tenants
                                    if not (
                                        isinstance(t_item, dict)
                                        and _digits_token(t_item.get("phone") or t_item.get("mobile"))[-10:] == tenant_digits
                                    )
                                ]
                                if len(filtered_tenants) != len(orig_tenants):
                                    layout_changed = True
                                    new_rooms.append({**room_obj, "tenants": filtered_tenants})
                                else:
                                    new_rooms.append(room_obj)
                            updated_layout.append({**floor_obj, "rooms": new_rooms})
                        if layout_changed:
                            req.property.layout_data = updated_layout
                            req.property.save(update_fields=["layout_data", "updated_at"])

                    req.tenant.current_property_name = ""
                    req.tenant.current_room = ""
                    req.tenant.current_bed = ""
                    req.tenant.save(
                        update_fields=[
                            "current_property_name",
                            "current_room",
                            "current_bed",
                            "updated_at",
                        ]
                    )
            else:
                if req.tenant and req.property:
                    TenantJoiningRequest.objects.filter(
                        tenant=req.tenant,
                        property=req.property,
                        status=TenantJoiningRequest.Status.APPROVED,
                    ).update(
                        vacated_date=vac_date_val,
                        vacated_time=eff_time,
                        updated_at=now,
                    )

    return req
