"""Application use cases for Tenant joining requests lifecycle."""
from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal
import re
from typing import Any, Dict, Optional
from django.db import transaction
from django.db.models import Q, QuerySet
from django.utils import timezone

from apps.bookings.domain.pricing import validate_and_calculate_rent
from apps.owners.models import Owner
from apps.properties.models import BuildingRoom, Property
from apps.tenants.models import Tenant, TenantJoiningRequest
from apps.tenants.repositories import (
    TenantJoiningRequestRepository,
    TenantRepository,
)
from shared.exceptions import (
    AuthorizationError,
    ResourceConflictError,
    ResourceNotFoundError,
    ValidationError,
)


def _normalize_room_token(value: Any) -> str:
    return re.sub(r"^(room|rm|floor|fl)\s*", "", str(value or "").strip().lower()).strip()


def _normalize_sharing_label(value: Any) -> str:
    clean = str(value or "").strip()
    if not clean:
        return ""
    if clean.isdigit():
        return f"{clean} Sharing"
    lower = clean.lower()
    if lower in ("single", "one", "1 bed"):
        return "1 Sharing"
    if lower in ("double", "two", "2 beds"):
        return "2 Sharing"
    if lower in ("triple", "three", "3 beds"):
        return "3 Sharing"
    m = re.match(r"^(\d+)\s*beds?$", lower)
    if m:
        return f"{m.group(1)} Sharing"
    return clean


def _is_room_dict_ac(rm: Dict[str, Any]) -> bool:
    if rm.get("isAc") is True or rm.get("is_ac") is True:
        return True
    ac_str = str(rm.get("acType") or rm.get("ac_type") or rm.get("ac") or "").strip().upper()
    if ac_str in ("AC", "A/C", "TRUE", "1"):
        return True
    return str(rm.get("isAc") if rm.get("isAc") is not None else rm.get("is_ac", "")).strip().lower() in ("true", "1")


def _property_supports_ac(property_obj: Property) -> bool:
    if float(getattr(property_obj, "ac_extra_charge", 0.0) or 0.0) > 0:
        return True
    if BuildingRoom.objects.filter(floor__property=property_obj).filter(
        Q(is_ac=True) | Q(ac_type__iexact="AC")
    ).exists():
        return True
    layout = getattr(property_obj, "layout_data", None)
    if isinstance(layout, list):
        for fl in layout:
            if not isinstance(fl, dict):
                continue
            for rm in fl.get("rooms") or fl.get("floor_rooms") or []:
                if isinstance(rm, dict) and _is_room_dict_ac(rm):
                    return True
    return any(
        "ac" in str(fac).lower() or "air conditioner" in str(fac).lower() or "air conditioning" in str(fac).lower()
        for fac in (getattr(property_obj, "facilities", None) or [])
    )


def _resolve_allotted_room_meta(
    property_obj: Optional[Property],
    floor: str = "",
    room_number: str = "",
) -> Dict[str, Any]:
    if not property_obj or not room_number:
        return {}
    target_room = _normalize_room_token(room_number)
    target_floor = _normalize_room_token(floor)
    target_floor_digits = "".join(filter(str.isdigit, target_floor))
    if not target_room:
        return {}

    rooms_qs = (
        BuildingRoom.objects.filter(floor__property=property_obj).select_related("floor")
        if isinstance(property_obj, Property) and getattr(property_obj, "pk", None)
        else ()
    )
    fallback_meta: Dict[str, Any] = {}
    for room in rooms_qs:
        if _normalize_room_token(room.number) == target_room:
            ac_label = "AC" if (room.is_ac or str(room.ac_type).strip().upper() == "AC") else "Non-AC"
            sharing_label = _normalize_sharing_label(room.sharing) or (
                f"{room.bed_count} Sharing" if room.bed_count else ""
            )
            rent_val = float(room.rent) if room.rent and float(room.rent) > 0 else None
            fl_label = (
                (room.floor.name or (f"Floor {room.floor.floor_number}" if room.floor.floor_number is not None else ""))
                if room.floor
                else ""
            )
            meta = {
                "ac_type": ac_label,
                "sharing": sharing_label or None,
                "rent": rent_val,
                "floor_label": fl_label or None,
            }
            fl_name = _normalize_room_token(room.floor.name if room.floor else "")
            fl_num = str(room.floor.floor_number) if room.floor else ""
            if target_floor and (target_floor in (fl_name, fl_num) or (target_floor_digits and target_floor_digits == fl_num)):
                return meta
            if not fallback_meta:
                fallback_meta = meta
    if fallback_meta:
        return fallback_meta

    layout = getattr(property_obj, "layout_data", None)
    if isinstance(layout, list):
        for fl in layout:
            if not isinstance(fl, dict):
                continue
            raw_fl_name = str(fl.get("name") or fl.get("label") or fl.get("floorName") or "").strip()
            fl_name = _normalize_room_token(raw_fl_name)
            fl_num = str(fl.get("floorNumber") if fl.get("floorNumber") is not None else fl.get("floorNo", ""))
            floor_matches = bool(target_floor) and (
                target_floor in (fl_name, fl_num) or (target_floor_digits and target_floor_digits == fl_num)
            )
            for rm in fl.get("rooms") or fl.get("floor_rooms") or []:
                if not isinstance(rm, dict):
                    continue
                rm_token = _normalize_room_token(rm.get("roomNumber") or rm.get("roomNo") or rm.get("number") or rm.get("label"))
                if rm_token != target_room:
                    continue
                has_explicit = any(k in rm for k in ("isAc", "is_ac", "acType", "ac_type", "ac"))
                ac_label = ("AC" if _is_room_dict_ac(rm) else "Non-AC") if has_explicit else None
                sharing_raw = _normalize_sharing_label(rm.get("sharing") or rm.get("sharingType") or "")
                if not sharing_raw:
                    raw_beds = rm.get("bedCount") if rm.get("bedCount") is not None else rm.get("beds")
                    try:
                        b_num = len(raw_beds) if isinstance(raw_beds, list) else int(raw_beds or 0)
                        if b_num > 0:
                            sharing_raw = f"{b_num} Sharing"
                    except (ValueError, TypeError):
                        pass
                try:
                    raw_pr = float(rm.get("rent") or rm.get("price") or 0)
                    rent_val = raw_pr if raw_pr > 0 else None
                except (ValueError, TypeError):
                    rent_val = None
                meta = {
                    "ac_type": ac_label,
                    "sharing": sharing_raw or None,
                    "rent": rent_val,
                    "floor_label": raw_fl_name or None,
                }
                if floor_matches:
                    return meta
                if not fallback_meta:
                    fallback_meta = meta
    return fallback_meta


def _resolve_room_ac_type(
    property_obj: Optional[Property],
    floor: str = "",
    room_number: str = "",
) -> Optional[str]:
    return _resolve_allotted_room_meta(property_obj, floor, room_number).get("ac_type")


def _normalize_ac_input(value: Any) -> str:
    norm = str(value or "").strip().upper()
    if norm in ("AC", "A/C", "TRUE", "1"):
        return "AC"
    if norm in ("NON-AC", "NON AC", "NONAC", "FALSE", "0"):
        return "Non-AC"
    return ""


def _close_vacated_stays_for_tenant(
    tenant: Tenant,
    target_date: Optional[date] = None,
) -> set:
    """
    Ensure any Approved joining request whose Vacate Notice has been approved and
    reached its effective date (or whose tenant stay fields were already cleared)
    is closed (WITHDRAWN) so the tenant can book again.
    Returns property IDs that have an approved vacate notice effective on or before target_date.
    """
    import json
    from django.utils import timezone
    from apps.tenants.models import TenantIssue

    scheduled_vacated_prop_ids: set = set()

    approved_vacates = TenantIssue.objects.filter(
        tenant=tenant,
        category__startswith="STAY_REQ::",
        category__icontains="vacat",
        status__iexact="Approved",
    ).select_related("property")

    if not approved_vacates.exists():
        return scheduled_vacated_prop_ids

    today = timezone.localdate()
    for vac in approved_vacates:
        raw_desc = str(vac.description or "")
        effective_date = ""
        effective_time = ""
        if raw_desc.startswith("STAY_META::"):
            first_nl = raw_desc.find("\n")
            json_part = raw_desc[len("STAY_META::") : (first_nl if first_nl >= 0 else None)]
            try:
                meta = json.loads(json_part)
                if isinstance(meta, dict):
                    effective_date = str(
                        meta.get("vacateDate") or meta.get("effectiveDate") or ""
                    ).strip()
                    effective_time = str(
                        meta.get("vacatedTime") or meta.get("effectiveTime") or ""
                    ).strip()
            except (ValueError, TypeError):
                effective_date = ""
                effective_time = ""

        reached = True
        reached_for_target = True
        if effective_date:
            try:
                parsed_vac_date = datetime.strptime(effective_date[:10], "%Y-%m-%d").date()
                reached = parsed_vac_date <= today
                reached_for_target = parsed_vac_date <= (target_date or today)
            except (ValueError, TypeError):
                reached = True
                reached_for_target = True

        if reached_for_target and vac.property_id:
            scheduled_vacated_prop_ids.add(vac.property_id)

        if not reached:
            continue

        now_dt = timezone.now()
        vac_date_val = effective_date or today.strftime("%Y-%m-%d")
        vac_time_val = effective_time or timezone.localtime(vac.resolved_at or vac.updated_at or now_dt).strftime("%I:%M %p")
        vac_cutoff = vac.resolved_at or vac.updated_at or vac.created_at
        qs = TenantJoiningRequest.objects.filter(
            tenant=tenant,
            status=TenantJoiningRequest.Status.APPROVED,
            created_at__lte=vac_cutoff,
        )
        if vac.property_id:
            qs = qs.filter(property_id=vac.property_id)
        closed_count = qs.update(
            status=TenantJoiningRequest.Status.WITHDRAWN,
            is_deleted=True,
            vacated_date=vac_date_val,
            vacated_time=vac_time_val,
            vacated_at=now_dt,
            updated_at=now_dt,
        )

        has_newer_approved = TenantJoiningRequest.objects.filter(
            tenant=tenant,
            status=TenantJoiningRequest.Status.APPROVED,
            created_at__gt=vac_cutoff,
        ).exists()

        if not has_newer_approved and (
            closed_count > 0
            or (
                vac.property
                and tenant.current_property_name
                and tenant.current_property_name.strip().lower()
                == str(vac.property.name or "").strip().lower()
            )
        ):
            if vac.property:
                from apps.tenants.application.allocation_sync import remove_tenant_from_property_layout

                remove_tenant_from_property_layout(vac.property, tenant)
            tenant.current_property_name = ""
            tenant.current_room = ""
            tenant.current_bed = ""
            tenant.save(
                update_fields=[
                    "current_property_name",
                    "current_room",
                    "current_bed",
                    "updated_at",
                ]
            )

    return scheduled_vacated_prop_ids


def find_active_stay_in_other_property(
    tenant: Optional[Tenant],
    exclude_property_id: Any = None,
    target_date: Optional[date] = None,
) -> Optional[TenantJoiningRequest]:
    """
    Return an active Approved TenantJoiningRequest for the tenant in another property,
    after closing any stays with an approved, effective Vacate Notice.
    """
    if not tenant:
        return None
    scheduled_vacated_prop_ids = _close_vacated_stays_for_tenant(tenant, target_date=target_date)
    qs = TenantJoiningRequest.objects.filter(
        tenant=tenant,
        status=TenantJoiningRequest.Status.APPROVED,
    )
    if exclude_property_id:
        qs = qs.exclude(property_id=exclude_property_id)
    if scheduled_vacated_prop_ids:
        qs = qs.exclude(property_id__in=scheduled_vacated_prop_ids)
    return qs.select_related("property").order_by("-updated_at", "-created_at").first()


def create_tenant_joining_request_use_case(user: Any, data: Dict[str, Any]) -> TenantJoiningRequest:
    """
    Tenant submits a request to join a property.
    Validates tenant, property, owner relationship, check-in date, rent and prevents duplicate pending submissions.
    """
    tenant = TenantRepository.get_by_user(user)
    if not tenant:
        tenant = Tenant.objects.filter(mobile_number=user.mobile).first()
        if not tenant:
            tenant = TenantRepository.create_tenant(
                user=user,
                mobile_number=user.mobile,
                full_name=getattr(user, "full_name", "") or "",
            )

    prop_id = data.get("normalized_property_id") or data.get("propertyId") or data.get("property_id")
    property_obj = None
    if prop_id:
        try:
            property_obj = Property.objects.filter(id=prop_id).first()
        except Exception:
            property_obj = None
        if not property_obj:
            property_obj = (
                Property.objects.filter(property_code=prop_id).first()
                or Property.objects.filter(property_code__iexact=str(prop_id).strip()).first()
            )
    if not property_obj:
        name_candidate = data.get("propertyName") or data.get("property_name") or data.get("title")
        if name_candidate:
            property_obj = Property.objects.filter(name__iexact=str(name_candidate).strip()).first()
    if not property_obj:
        raise ResourceNotFoundError(message="The selected property could not be found.")

    owner = property_obj.owner
    if not owner and property_obj.owner_id:
        digits = "".join(filter(str.isdigit, str(property_obj.owner_id)))[-10:]
        owner = (
            Owner.objects.filter(mobile_number=property_obj.owner_id).first()
            or Owner.objects.filter(mobile_number__endswith=digits).first()
        )
    if not owner:
        raise ResourceNotFoundError(message="The owner for this property could not be found.")

    # Prevent duplicate pending submissions for the same property
    if TenantJoiningRequestRepository.has_pending_request(tenant, property_obj):
        raise ResourceConflictError(
            message="You already have an active pending joining request for this property. Please wait for the owner to review it."
        )

    # Parse optional check-in date early to evaluate scheduled vacate notices against it
    raw_date = data.get("normalized_check_in") or data.get("checkInDate") or data.get("check_in_date")
    parsed_target_date: Optional[date] = None
    try:
        if isinstance(raw_date, (datetime, date)):
            parsed_target_date = raw_date if isinstance(raw_date, date) else raw_date.date()
        elif raw_date:
            parsed_target_date = datetime.strptime(str(raw_date).strip(), "%Y-%m-%d").date()
    except (ValueError, TypeError):
        parsed_target_date = None

    # Close any stays that already have an approved, effective Vacate Notice (or cleared stay fields)
    scheduled_vacated_prop_ids = _close_vacated_stays_for_tenant(tenant, target_date=parsed_target_date)

    # Prevent already-joined tenants from booking another hostel while actively staying in one
    active_stay_qs = TenantJoiningRequest.objects.filter(
        tenant=tenant,
        status=TenantJoiningRequest.Status.APPROVED,
    )
    if scheduled_vacated_prop_ids:
        active_stay_qs = active_stay_qs.exclude(property_id__in=scheduled_vacated_prop_ids)
    active_stay = (
        active_stay_qs
        .select_related("property")
        .order_by("-updated_at", "-created_at")
        .first()
    )
    if active_stay:
        stay_name = active_stay.property.name if active_stay.property else "another hostel"
        raise ResourceConflictError(
            message=f"You are already in {stay_name}. Please vacate this hostel first and then you can book another hostel."
        )

    # Validate check-in date
    try:
        if isinstance(raw_date, (datetime, date)):
            check_in_d = raw_date if isinstance(raw_date, date) else raw_date.date()
        else:
            check_in_d = datetime.strptime(str(raw_date).strip(), "%Y-%m-%d").date()
    except (ValueError, TypeError):
        raise ValidationError(message="Please provide a valid check-in date in YYYY-MM-DD format.")

    category = data.get("normalized_category") or data.get("category", "New Tenant Joining")
    is_existing = str(category).strip().lower() in ("existing tenant", "existing resident")

    from django.utils import timezone

    if not is_existing and check_in_d < timezone.localdate():
        raise ValidationError(message="Check-in date cannot be in the past.")

    floor = data.get("normalized_floor") or data.get("floor", "")
    room_number = data.get("normalized_room_number") or data.get("roomNumber") or data.get("room_number", "")
    bed_number = data.get("normalized_bed_number") or data.get("bedNumber") or data.get("bed_number", "")

    if "explicit_ac_supplied" in data:
        explicit_ac_supplied = bool(data.get("explicit_ac_supplied"))
    else:
        explicit_ac_supplied = any(
            k in data and str(data.get(k) or "").strip() not in ("", "None")
            for k in ("roomAcType", "room_ac_type")
        ) or bool(data.get("isAc") or data.get("is_ac"))
    ac_type = data.get("normalized_ac_type") or data.get("roomAcType") or "Non-AC"
    explicit_sharing_supplied = bool(data.get("explicit_sharing_supplied"))
    sharing = _normalize_sharing_label(data.get("normalized_sharing") or data.get("sharing")) or "1 Sharing"

    if is_existing and room_number:
        room_meta = _resolve_allotted_room_meta(property_obj, floor, room_number)
        if not explicit_ac_supplied and room_meta.get("ac_type"):
            ac_type = room_meta["ac_type"]
        if room_meta.get("sharing") and (
            not explicit_sharing_supplied
            or str(room_meta["sharing"]).strip().lower() != sharing.lower()
        ):
            sharing = str(room_meta["sharing"]).strip()

    # Enforce property AC capabilities only if owner configured zero AC capability anywhere
    if str(ac_type).strip().upper() == "AC" and not _property_supports_ac(property_obj):
        ac_type = "Non-AC"

    requested_rent = data.get("normalized_rent") or data.get("monthlyRent")

    # Validate rent: for existing tenants, honor their actual monthly payment if provided
    if is_existing and requested_rent is not None:
        try:
            req_val = float(requested_rent)
            if req_val > 0:
                validated_rent = Decimal(f"{req_val:.2f}")
            else:
                validated_rent = validate_and_calculate_rent(
                    property_obj=property_obj,
                    sharing=sharing,
                    room_ac_type=ac_type,
                    requested_rent=requested_rent,
                )
        except (ValueError, TypeError):
            validated_rent = validate_and_calculate_rent(
                property_obj=property_obj,
                sharing=sharing,
                room_ac_type=ac_type,
                requested_rent=requested_rent,
            )
    else:
        validated_rent = validate_and_calculate_rent(
            property_obj=property_obj,
            sharing=sharing,
            room_ac_type=ac_type,
            requested_rent=requested_rent,
        )

    aadhaar_number = data.get("normalized_aadhaar_number") or data.get("aadhaarNumber", "")
    aadhaar_front = data.get("normalized_aadhaar_front") or data.get("aadhaarFrontImage") or data.get("aadhaarFile", "")
    aadhaar_back = data.get("normalized_aadhaar_back") or data.get("aadhaarBackImage", "")
    payment_proof = (
        data.get("normalized_payment_proof")
        or data.get("paymentProofImage")
        or data.get("paymentProof")
        or data.get("payment_proof_image", "")
    )
    id_proof_status = (
        TenantJoiningRequest.IDProofStatus.SUBMITTED
        if (aadhaar_number or aadhaar_front or aadhaar_back)
        else TenantJoiningRequest.IDProofStatus.NOT_SUBMITTED
    )

    with transaction.atomic():
        check_in_time = (
            str(data.get("normalized_check_in_time") or data.get("checkInTime") or data.get("check_in_time") or "").strip()
            or timezone.localtime(timezone.now()).strftime("%I:%M %p")
        )
        request_obj = TenantJoiningRequestRepository.create_request(
            tenant=tenant,
            property_obj=property_obj,
            owner=owner,
            check_in_date=check_in_d,
            check_in_time=check_in_time,
            room_ac_type=ac_type,
            sharing=sharing,
            monthly_rent=validated_rent,
            status=TenantJoiningRequest.Status.PENDING,
            category=category,
            floor=floor,
            room_number=room_number,
            bed_number=bed_number,
            aadhaar_number=aadhaar_number,
            aadhaar_front_image=aadhaar_front,
            aadhaar_back_image=aadhaar_back,
            payment_proof_image=payment_proof,
            id_proof_status=id_proof_status,
        )

    return request_obj


def get_tenant_joining_requests_use_case(user: Any, status: Optional[str] = None) -> QuerySet[TenantJoiningRequest]:
    """Retrieve joining requests submitted by the authenticated tenant."""
    tenant = TenantRepository.get_by_user(user)
    if not tenant:
        mobile = getattr(user, "mobile", None) or getattr(user, "mobile_number", None) or ""
        tenant = TenantRepository.get_by_mobile(mobile) if mobile else None
    if not tenant:
        return TenantJoiningRequest.objects.none()
    _close_vacated_stays_for_tenant(tenant)
    return TenantJoiningRequestRepository.filter_by_tenant(tenant, status=status)


def get_owner_joining_requests_use_case(user: Any, status: Optional[str] = None) -> QuerySet[TenantJoiningRequest]:
    """Retrieve joining requests received by the authenticated owner for their properties."""
    owner = Owner.objects.filter(user=user).first()
    if not owner and getattr(user, "mobile", None):
        digits = "".join(filter(str.isdigit, str(user.mobile)))[-10:]
        owner = Owner.objects.filter(mobile_number=user.mobile).first() or (
            Owner.objects.filter(mobile_number__endswith=digits).first() if digits else None
        )
    if not owner:
        return TenantJoiningRequest.objects.none()
    return TenantJoiningRequestRepository.filter_by_owner(owner, status=status, user=user)


def update_joining_request_status_use_case(
    user: Any,
    request_id: str,
    new_status: str,
    admin_note: str = "",
    floor: str = "",
    room_number: str = "",
    bed_number: str = "",
    room_ac_type: str = "",
    sharing: str = "",
    monthly_rent: Optional[Any] = None,
) -> TenantJoiningRequest:
    """
    Owner approves or rejects a tenant joining request and optionally allots floor, room, and bed.
    """
    owner = Owner.objects.filter(user=user).first()
    if not owner and getattr(user, "mobile", None):
        digits = "".join(filter(str.isdigit, str(user.mobile)))[-10:]
        owner = Owner.objects.filter(mobile_number=user.mobile).first() or (
            Owner.objects.filter(mobile_number__endswith=digits).first() if digits else None
        )
    if not owner:
        raise AuthorizationError(message="Only property owners are authorized to perform this action.")

    req = TenantJoiningRequestRepository.get_by_id(request_id)
    if not req:
        raise ResourceNotFoundError(message="Joining request not found.")

    req_owner_digits = "".join(filter(str.isdigit, str(getattr(req.owner, "mobile_number", "") or "")))[-10:]
    owner_digits = "".join(filter(str.isdigit, str(getattr(owner, "mobile_number", "") or "")))[-10:]
    if (
        req.owner_id != owner.id
        and req.owner.mobile_number != owner.mobile_number
        and not (req_owner_digits and owner_digits and req_owner_digits == owner_digits)
    ):
        raise AuthorizationError(message="You are not authorized to manage requests for this property.")

    formatted_status = str(new_status).strip().capitalize()
    if formatted_status not in ("Approved", "Rejected", "Pending"):
        raise ValidationError(message="Invalid status. Must be 'Approved', 'Rejected', or 'Pending'.")

    normalized_ac = _normalize_ac_input(room_ac_type)
    clean_sharing = str(sharing or "").strip()
    has_allotment = bool(
        floor or room_number or bed_number or normalized_ac or clean_sharing or monthly_rent is not None
    )
    if req.status == formatted_status and not has_allotment and not admin_note:
        return req

    with transaction.atomic():
        prev_ac = req.room_ac_type
        prev_sharing = req.sharing
        req.status = formatted_status
        if admin_note:
            req.admin_note = admin_note
        if floor:
            req.floor = floor
        if room_number:
            req.room_number = room_number
        if bed_number:
            req.bed_number = bed_number

        update_fields = ["status", "admin_note", "updated_at"]
        if floor:
            update_fields.append("floor")
        if room_number:
            update_fields.append("room_number")
        if bed_number:
            update_fields.append("bed_number")

        target_room_no = room_number or req.room_number
        resolved_meta = (
            _resolve_allotted_room_meta(req.property, floor or req.floor, target_room_no)
            if target_room_no
            else {}
        )

        if not req.floor and resolved_meta.get("floor_label"):
            req.floor = resolved_meta["floor_label"]
            update_fields.append("floor")

        inferred_ac = normalized_ac or (resolved_meta.get("ac_type") if room_number else None)
        if inferred_ac:
            req.room_ac_type = inferred_ac
            update_fields.append("room_ac_type")

        resolved_sharing = clean_sharing or (
            str(resolved_meta.get("sharing") or "").strip() if room_number else ""
        )
        if resolved_sharing:
            req.sharing = resolved_sharing
            update_fields.append("sharing")

        is_existing = str(req.category).strip().lower() in ("existing tenant", "existing resident")
        if (
            formatted_status == "Approved"
            and not is_existing
            and req.payment_status == TenantJoiningRequest.PaymentStatus.PENDING
            and (has_allotment or resolved_meta)
        ):
            updated_rent: Optional[Decimal] = None
            if monthly_rent is not None:
                try:
                    rent_float = float(monthly_rent)
                    if rent_float > 0:
                        updated_rent = Decimal(f"{rent_float:.2f}")
                except (ValueError, TypeError):
                    pass
            if updated_rent is None and resolved_meta.get("rent"):
                updated_rent = Decimal(f"{float(resolved_meta['rent']):.2f}")
            elif (
                updated_rent is None
                and req.property
                and (req.room_ac_type != prev_ac or req.sharing != prev_sharing)
            ):
                updated_rent = validate_and_calculate_rent(
                    property_obj=req.property,
                    sharing=req.sharing or "1 Sharing",
                    room_ac_type=req.room_ac_type or "Non-AC",
                )
            if updated_rent is not None and updated_rent > 0:
                req.monthly_rent = updated_rent
                update_fields.append("monthly_rent")
        if formatted_status == "Approved":
            if req.tenant:
                other_active_stay = find_active_stay_in_other_property(
                    req.tenant,
                    exclude_property_id=req.property_id,
                    target_date=req.check_in_date,
                )
                if other_active_stay:
                    stay_name = (
                        other_active_stay.property.name
                        if other_active_stay.property
                        else "another hostel"
                    )
                    raise ResourceConflictError(
                        message=(
                            f"Tenant is already in {stay_name}. "
                            "Please vacate that hostel before booking or allocating another hostel."
                        )
                    )
            if not getattr(req, "check_in_time", ""):
                ref_dt = req.created_at or timezone.now()
                local_dt = timezone.localtime(ref_dt) if timezone.is_aware(ref_dt) else ref_dt
                req.check_in_time = local_dt.strftime("%I:%M %p")
                update_fields.append("check_in_time")
            if is_existing:
                if req.aadhaar_number or req.aadhaar_front_image:
                    req.id_proof_status = TenantJoiningRequest.IDProofStatus.APPROVED
                    update_fields.append("id_proof_status")
                req.payment_status = TenantJoiningRequest.PaymentStatus.FULLY_PAID
                update_fields.append("payment_status")

            if req.tenant and (req.room_number or req.bed_number):
                if req.property_id:
                    TenantJoiningRequest.objects.filter(
                        tenant=req.tenant,
                        property_id=req.property_id,
                        status=TenantJoiningRequest.Status.APPROVED,
                    ).exclude(id=req.id).update(status=TenantJoiningRequest.Status.WITHDRAWN)
                req.tenant.is_verified = True
                if req.property:
                    req.tenant.current_property_name = getattr(req.property, "name", "") or getattr(req.property, "title", "")
                if req.room_number:
                    req.tenant.current_room = req.room_number
                if req.bed_number:
                    req.tenant.current_bed = req.bed_number
                req.tenant.save(
                    update_fields=[
                        "is_verified",
                        "current_property_name",
                        "current_room",
                        "current_bed",
                        "updated_at",
                    ]
                )

        if formatted_status == "Rejected":
            now_dt = timezone.now()
            req.vacated_date = timezone.localdate().strftime("%Y-%m-%d")
            req.vacated_time = timezone.localtime(now_dt).strftime("%I:%M %p")
            req.vacated_at = now_dt
            update_fields.extend(["vacated_date", "vacated_time", "vacated_at"])
            paid_amt = Decimal(str(getattr(req, "paid_amount", 0) or 0))
            if (
                req.payment_status in (
                    TenantJoiningRequest.PaymentStatus.FULLY_PAID,
                    TenantJoiningRequest.PaymentStatus.ADVANCE_PAID,
                )
                or paid_amt > Decimal("0")
            ):
                req.payment_status = TenantJoiningRequest.PaymentStatus.REFUND_INITIATED
                update_fields.append("payment_status")
                if not admin_note:
                    req.admin_note = "Booking cancelled by owner. Full refund initiated to tenant."
                    update_fields.append("admin_note")

            req.floor = ""
            req.room_number = ""
            req.bed_number = ""
            update_fields.extend(["floor", "room_number", "bed_number"])
            if req.tenant:
                req.tenant.current_room = ""
                req.tenant.current_bed = ""
                req.tenant.save(update_fields=["current_room", "current_bed", "updated_at"])

        req.save(update_fields=list(set(update_fields)))

    return req


def withdraw_tenant_joining_request_use_case(user: Any, request_id: str) -> TenantJoiningRequest:
    """
    Tenant withdraws their pending joining request.
    """
    tenant = TenantRepository.get_by_user(user)
    if not tenant:
        tenant = Tenant.objects.filter(mobile_number=user.mobile).first()
    if not tenant:
        raise AuthorizationError(message="Tenant profile not found.")

    req = TenantJoiningRequestRepository.get_by_id(request_id)
    if not req:
        raise ResourceNotFoundError(message="Joining request not found.")

    if req.tenant_id != tenant.id and req.tenant.mobile_number != tenant.mobile_number:
        raise AuthorizationError(message="You are not authorized to withdraw this request.")

    if req.status != TenantJoiningRequest.Status.PENDING:
        raise ValidationError(
            message=f"Only pending requests can be withdrawn. Current status is {req.status}."
        )

    with transaction.atomic():
        req.status = TenantJoiningRequest.Status.WITHDRAWN
        req.save(update_fields=["status", "updated_at"])

    return req


def get_tenant_active_stay_use_case(user: Any) -> Optional[TenantJoiningRequest]:
    """
    Retrieve the tenant's current active stay or most recent approved joining request.
    Includes full relationship pre-fetching for instant fast serialization of stay details.
    """
    tenant = TenantRepository.get_by_user(user)
    if not tenant:
        mobile = getattr(user, "mobile", None) or getattr(user, "mobile_number", None) or ""
        tenant = TenantRepository.get_by_mobile(mobile) if mobile else None
    if not tenant:
        return None

    _close_vacated_stays_for_tenant(tenant)

    # 1. Primary: Approved stay with allotted room/bed or existing tenant
    active_req = (
        TenantJoiningRequest.objects.filter(
            tenant=tenant,
            status=TenantJoiningRequest.Status.APPROVED,
        )
        .exclude(status__in=[TenantJoiningRequest.Status.REJECTED, TenantJoiningRequest.Status.WITHDRAWN])
        .filter(
            Q(room_number__isnull=False, room_number__gt="") |
            Q(bed_number__isnull=False, bed_number__gt="") |
            Q(category=TenantJoiningRequest.Category.EXISTING_TENANT)
        )
        .select_related("property", "owner", "tenant")
        .order_by("-updated_at", "-created_at")
        .first()
    )

    # 2. Secondary: Any approved request (awaiting room allotment)
    if not active_req:
        active_req = (
            TenantJoiningRequest.objects.filter(
                tenant=tenant,
                status=TenantJoiningRequest.Status.APPROVED,
            )
            .exclude(status__in=[TenantJoiningRequest.Status.REJECTED, TenantJoiningRequest.Status.WITHDRAWN])
            .select_related("property", "owner", "tenant")
            .order_by("-updated_at", "-created_at")
            .first()
        )

    # 3. Tertiary: Fully paid request
    if not active_req:
        active_req = (
            TenantJoiningRequest.objects.filter(
                tenant=tenant,
                payment_status=TenantJoiningRequest.PaymentStatus.FULLY_PAID,
            )
            .exclude(status__in=[TenantJoiningRequest.Status.REJECTED, TenantJoiningRequest.Status.WITHDRAWN])
            .select_related("property", "owner", "tenant")
            .order_by("-updated_at", "-created_at")
            .first()
        )

    return active_req


__all__ = [
    "create_tenant_joining_request_use_case",
    "get_tenant_joining_requests_use_case",
    "get_owner_joining_requests_use_case",
    "get_tenant_active_stay_use_case",
    "update_joining_request_status_use_case",
    "withdraw_tenant_joining_request_use_case",
]
