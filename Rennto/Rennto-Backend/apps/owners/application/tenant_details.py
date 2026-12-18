"""Application use cases for comprehensive Owner Tenant Details (Aadhaar, Payments, Vacate tracking)."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Dict, List, Optional
import uuid

from django.db.models import Q
from django.utils import timezone

from apps.owners.models import Owner
from apps.payments.infrastructure.models import PaymentTransaction
from apps.properties.interfaces.serializers import PropertyResponseSerializer
from apps.properties.models import Property
from apps.tenants.application.allocation_sync import remove_tenant_from_property_layout
from apps.tenants.application.stay_requests import (
    STAY_REQ_CATEGORY_PREFIX,
    decode_stay_request_description,
)
from apps.tenants.models import Tenant, TenantIssue, TenantJoiningRequest
from shared.exceptions import ValidationError


def _digits_last10(value: Any) -> str:
    digits = "".join(filter(str.isdigit, str(value or "")))
    return digits[-10:] if len(digits) >= 10 else digits


def _format_dt_parts(dt: Any) -> tuple[str, str, str]:
    """Return (YYYY-MM-DD, hh:mm AM/PM, ISO string) in local timezone."""
    if not dt:
        return "", "", ""
    local_dt = timezone.localtime(dt) if timezone.is_aware(dt) else dt
    return (
        local_dt.strftime("%Y-%m-%d"),
        local_dt.strftime("%I:%M %p"),
        local_dt.isoformat(),
    )


def _format_display_datetime(dt: Any) -> str:
    if not dt:
        return ""
    local_dt = timezone.localtime(dt) if timezone.is_aware(dt) else dt
    return local_dt.strftime("%d %b %Y, %I:%M %p")


def _resolve_owner_properties(
    user: Any,
    property_id: Optional[str] = None,
    property_code: Optional[str] = None,
) -> List[Property]:
    owner = getattr(user, "owner_profile", None) or Owner.objects.filter(user=user).first()
    auth_mobile = getattr(user, "mobile", "") or ""
    auth_digits = _digits_last10(auth_mobile)

    owner_filter = Q()
    if owner:
        owner_filter |= Q(owner=owner)
        if owner.mobile_number:
            owner_filter |= Q(owner__mobile_number=owner.mobile_number)
        owner_digits = _digits_last10(owner.mobile_number)
        if owner_digits:
            owner_filter |= Q(owner__mobile_number__endswith=owner_digits)
    if auth_digits:
        owner_filter |= Q(owner__mobile_number__endswith=auth_digits)

    if not owner_filter:
        return []

    qs = Property.objects.filter(owner_filter).distinct().order_by("-created_at")

    if property_id:
        try:
            prop_uuid = uuid.UUID(str(property_id))
            return list(qs.filter(id=prop_uuid))
        except (ValueError, TypeError, AttributeError):
            return list(qs.filter(property_code=str(property_id).strip()))

    if property_code:
        return list(qs.filter(property_code=str(property_code).strip()))

    props = list(qs)
    return props[:1] if props else []


def _serialize_transaction(
    tx: PaymentTransaction,
    linked_req: Optional[TenantJoiningRequest] = None,
) -> Dict[str, Any]:
    effective_dt = tx.paid_at or tx.created_at
    date_part, time_part, iso_part = _format_dt_parts(effective_dt)
    proof_image = (tx.payment_proof_image or "").strip()
    if not proof_image and linked_req is not None:
        proof_image = (getattr(linked_req, "payment_proof_image", "") or "").strip()
    prop_name = (tx.property.name if tx.property else "") or (
        linked_req.property.name
        if linked_req is not None and getattr(linked_req, "property", None)
        else ""
    )
    return {
        "id": str(tx.id),
        "transactionId": tx.transaction_id,
        "receiptNumber": f"REC-{tx.transaction_id}",
        "amount": float(tx.amount or 0),
        "currency": tx.currency or "INR",
        "transactionType": tx.transaction_type,
        "paymentType": tx.payment_type,
        "paymentMethod": tx.payment_method,
        "status": tx.status,
        "paymentProofImage": proof_image,
        "notes": tx.notes or "",
        "propertyName": prop_name,
        "paidAt": _format_display_datetime(effective_dt),
        "paidAtIso": iso_part,
        "date": date_part,
        "time": time_part,
    }


def _collect_tenant_payments(
    prop: Property,
    tenant_obj: Optional[Tenant],
    phone_digits: str,
    prop_transactions: List[PaymentTransaction],
    prop_requests: List[TenantJoiningRequest],
) -> tuple[List[Dict[str, Any]], float, float, float, int]:
    """Build complete chronological payment ledger for one tenant at a property."""
    items: List[Dict[str, Any]] = []
    seen_tx_ids: set[str] = set()
    seen_req_ids: set[str] = set()
    req_by_id: Dict[str, TenantJoiningRequest] = {str(r.id): r for r in prop_requests}

    for tx in prop_transactions:
        tx_tenant_digits = _digits_last10(getattr(tx.tenant, "mobile_number", ""))
        matches_tenant = (
            (tenant_obj and tx.tenant_id == tenant_obj.id)
            or (phone_digits and tx_tenant_digits and tx_tenant_digits == phone_digits)
        )
        if not matches_tenant:
            continue
        if tx.transaction_id in seen_tx_ids:
            continue
        seen_tx_ids.add(tx.transaction_id)
        linked_req = None
        if tx.joining_request_id:
            req_key = str(tx.joining_request_id)
            seen_req_ids.add(req_key)
            linked_req = req_by_id.get(req_key)
        items.append(_serialize_transaction(tx, linked_req=linked_req))

    # Synthesize payments from TenantJoiningRequest rows not yet in PaymentTransaction
    for req in prop_requests:
        req_digits = _digits_last10(getattr(req.tenant, "mobile_number", ""))
        matches_req = (
            (tenant_obj and req.tenant_id == tenant_obj.id)
            or (phone_digits and req_digits and req_digits == phone_digits)
        )
        if not matches_req:
            continue
        paid_amt = float(req.paid_amount or 0)
        if paid_amt <= 0 and req.payment_status in (
            TenantJoiningRequest.PaymentStatus.PENDING,
            "",
        ):
            continue
        if str(req.id) in seen_req_ids:
            continue
        if req.payment_transaction_id and req.payment_transaction_id in seen_tx_ids:
            continue

        tx_id = req.payment_transaction_id or f"REQ-{str(req.id)[:8].upper()}"
        seen_tx_ids.add(tx_id)
        eff_dt = req.paid_at or req.updated_at or req.created_at
        date_part, time_part, iso_part = _format_dt_parts(eff_dt)
        is_refund = req.payment_status in (
            TenantJoiningRequest.PaymentStatus.REFUND_INITIATED,
            TenantJoiningRequest.PaymentStatus.REFUND_COMPLETED,
        )
        items.append({
            "id": f"req-pay-{req.id}",
            "transactionId": tx_id,
            "receiptNumber": f"REC-{tx_id}",
            "amount": paid_amt,
            "currency": "INR",
            "transactionType": "REFUND" if is_refund else "PAYMENT",
            "paymentType": req.payment_type or "Full",
            "paymentMethod": "UPI",
            "status": "REFUNDED" if is_refund else "SUCCESS",
            "paymentProofImage": req.payment_proof_image or "",
            "notes": "",
            "propertyName": prop.name or "",
            "paidAt": _format_display_datetime(eff_dt),
            "paidAtIso": iso_part,
            "date": date_part,
            "time": time_part,
        })

    items.sort(key=lambda x: x.get("paidAtIso") or "", reverse=True)

    total_paid = 0.0
    total_refunded = 0.0
    security_deposit_paid = 0.0
    successful_count = 0
    for item in items:
        amt = float(item.get("amount") or 0)
        ttype = str(item.get("transactionType") or "").upper()
        ptype = str(item.get("paymentType") or "").lower()
        status_val = str(item.get("status") or "").upper()
        if ttype == "REFUND" or ptype == "refund":
            total_refunded += amt
        elif status_val in ("SUCCESS", "PAID", "VERIFIED", "COMPLETED"):
            total_paid += amt
            successful_count += 1
            if "deposit" in ptype or "security" in ptype:
                security_deposit_paid += amt

    return items, total_paid, total_refunded, security_deposit_paid, successful_count


def _pick_aadhaar_docs(
    requests: List[TenantJoiningRequest],
    fallback_num: str = "",
) -> tuple[str, str, str, str]:
    """Return (aadhaarNumber, aadhaarFrontImage, aadhaarBackImage, idProofStatus)."""
    num = fallback_num
    front = ""
    back = ""
    status = ""
    for req in requests:
        if not num and req.aadhaar_number:
            num = str(req.aadhaar_number).strip()
        if not front and req.aadhaar_front_image:
            front = str(req.aadhaar_front_image).strip()
        if not back and req.aadhaar_back_image:
            back = str(req.aadhaar_back_image).strip()
        if not status and req.id_proof_status:
            status = str(req.id_proof_status).strip()
        if num and front and back:
            break
    return num, front, back, status


def get_owner_tenant_details_use_case(
    user: Any,
    property_id: Optional[str] = None,
    property_code: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Return active and vacated tenants for owner's property, enriched with:
    - Previously uploaded Aadhaar front & back documents
    - Full payment history during their stay in the hostel
    - Existing vacated date + vacated time
    """
    props = _resolve_owner_properties(user, property_id=property_id, property_code=property_code)
    if not props:
        return {"propertyId": "", "propertyName": "", "securityDeposit": 0.0, "tenants": []}

    prop = props[0]
    prop_serializer = PropertyResponseSerializer()
    floors = prop_serializer.get_floors(prop)

    all_requests = list(
        TenantJoiningRequest.all_objects.filter(property=prop)
        .select_related("tenant", "property")
        .order_by("-updated_at", "-created_at")
    )
    prop_transactions = list(
        PaymentTransaction.objects.filter(
            Q(property=prop) | Q(joining_request__property=prop)
        )
        .select_related("tenant", "property", "joining_request")
        .distinct()
        .order_by("-paid_at", "-created_at")
    )
    vacate_notices = list(
        TenantIssue.objects.filter(
            property=prop,
            category__startswith=STAY_REQ_CATEGORY_PREFIX,
            category__icontains="vacat",
            status__iexact="Approved",
        )
        .select_related("tenant", "property")
        .order_by("-resolved_at", "-updated_at", "-created_at")
    )

    # Index requests and vacate notices by 10-digit tenant phone
    req_by_phone: Dict[str, List[TenantJoiningRequest]] = {}
    for req in all_requests:
        p = _digits_last10(getattr(req.tenant, "mobile_number", ""))
        if p:
            req_by_phone.setdefault(p, []).append(req)

    vacate_by_phone: Dict[str, Dict[str, str]] = {}
    for vac in vacate_notices:
        p = _digits_last10(getattr(vac.tenant, "mobile_number", ""))
        if not p or p in vacate_by_phone:
            continue
        meta, _ = decode_stay_request_description(vac.description)
        eff_date = str(meta.get("vacateDate") or meta.get("effectiveDate") or "").strip()
        eff_time = str(meta.get("vacatedTime") or meta.get("effectiveTime") or "").strip()
        res_date, res_time, res_iso = _format_dt_parts(vac.resolved_at or vac.updated_at or vac.created_at)
        vacate_by_phone[p] = {
            "vacatedDate": eff_date or res_date,
            "vacatedTime": eff_time or res_time,
            "vacatedAt": res_iso,
            "floor": str(meta.get("currentFloor") or vac.floor or ""),
            "room": str(meta.get("currentRoom") or vac.room_number or ""),
            "bed": str(meta.get("currentBed") or vac.bed_number or ""),
            "sharing": str(meta.get("currentSharing") or meta.get("preferredSharing") or ""),
            "roomAcType": str(meta.get("roomAcType") or "Non-AC"),
            "name": (vac.tenant.full_name if vac.tenant else "") or "Tenant",
            "phone": (vac.tenant.mobile_number if vac.tenant else "") or "",
        }

    records: List[Dict[str, Any]] = []
    seen_active_phones: set[str] = set()

    # 1. Active tenants from current property floors
    for fl in floors:
        floor_label = fl.get("floorName") or fl.get("name") or f"Floor {fl.get('floorNumber', 1)}"
        floor_no = fl.get("floorNumber") or 1
        for rm in fl.get("rooms", []):
            room_label = str(rm.get("roomNo") or rm.get("roomNumber") or rm.get("number") or "")
            room_is_ac = bool(rm.get("isAc")) or str(rm.get("acType") or "").strip().upper() == "AC"
            room_ac_label = "AC" if room_is_ac else "Non-AC"
            room_sharing_label = str(rm.get("sharing") or rm.get("sharingType") or f"{rm.get('bedCount') or 1} Sharing").strip()
            for ten in rm.get("tenants", []):
                raw_phone = str(ten.get("phone") or ten.get("mobile") or "")
                p_digits = _digits_last10(raw_phone)
                if p_digits:
                    seen_active_phones.add(p_digits)

                t_reqs = req_by_phone.get(p_digits, [])
                tenant_obj = t_reqs[0].tenant if t_reqs else (
                    Tenant.objects.filter(mobile_number__endswith=p_digits).first() if p_digits else None
                )
                aadhaar_num, front_img, back_img, id_status = _pick_aadhaar_docs(
                    t_reqs,
                    fallback_num=str(ten.get("aadharId") or ""),
                )
                if not front_img:
                    front_img = str(ten.get("aadhaarFrontImage") or ten.get("idUri") or "")
                if not back_img:
                    back_img = str(ten.get("aadhaarBackImage") or "")

                vac_info = vacate_by_phone.get(p_digits, {})
                vac_date = str(ten.get("vacatedDate") or vac_info.get("vacatedDate") or "")
                vac_time = str(ten.get("vacatedTime") or vac_info.get("vacatedTime") or "")
                if not vac_date and t_reqs:
                    vac_date = t_reqs[0].vacated_date or ""
                    vac_time = vac_time or t_reqs[0].vacated_time or ""

                payments, total_paid, total_refunded, deposit_paid, successful_count = _collect_tenant_payments(
                    prop=prop,
                    tenant_obj=tenant_obj,
                    phone_digits=p_digits,
                    prop_transactions=prop_transactions,
                    prop_requests=t_reqs,
                )

                check_in_time_val = str(ten.get("checkInTime") or "").strip()
                if not check_in_time_val and t_reqs:
                    check_in_time_val = str(getattr(t_reqs[0], "check_in_time", "") or "").strip()
                    if not check_in_time_val and t_reqs[0].created_at:
                        _, check_in_time_val, _ = _format_dt_parts(t_reqs[0].created_at)

                raw_ten_ac = str(ten.get("roomAcType") or (t_reqs[0].room_ac_type if t_reqs else "") or room_ac_label).strip()
                resolved_ac = "AC" if raw_ten_ac.upper() == "AC" else "Non-AC"
                resolved_sharing = str(ten.get("sharing") or (t_reqs[0].sharing if t_reqs else "") or room_sharing_label).strip()

                records.append({
                    "id": str(ten.get("id") or f"tenant-{p_digits or uuid.uuid4().hex[:8]}"),
                    "joiningRequestId": str(ten.get("joiningRequestId") or (t_reqs[0].id if t_reqs else "")),
                    "name": ten.get("name") or (tenant_obj.full_name if tenant_obj else "Tenant") or "Tenant",
                    "phone": raw_phone or (tenant_obj.mobile_number if tenant_obj else ""),
                    "floor": floor_no,
                    "floorLabel": floor_label,
                    "roomno": room_label,
                    "roomLabel": room_label,
                    "bed": ten.get("bed") or 1,
                    "rent": str(ten.get("rent") or "0").replace("₹", "").strip(),
                    "checkIn": str(ten.get("checkIn") or ""),
                    "checkInTime": check_in_time_val,
                    "roomAcType": resolved_ac,
                    "isAc": resolved_ac == "AC",
                    "sharing": resolved_sharing,
                    "status": ten.get("status") or "Active",
                    "isBlocked": bool(ten.get("isBlocked") or ten.get("status") == "Blocked"),
                    "isVacated": False,
                    "vacatedDate": vac_date,
                    "vacatedTime": vac_time,
                    "vacatedAt": vac_info.get("vacatedAt", ""),
                    "aadharId": aadhaar_num,
                    "aadhaarFrontImage": front_img,
                    "aadhaarBackImage": back_img,
                    "idUri": front_img or back_img,
                    "idProofStatus": id_status,
                    "securityDeposit": float(prop.security_deposit or 0),
                    "securityDepositPaid": deposit_paid,
                    "totalPaid": total_paid,
                    "totalRefunded": total_refunded,
                    "paymentCount": len(payments),
                    "successfulPaymentCount": successful_count,
                    "paymentHistory": payments,
                    "propertyId": str(prop.id),
                    "propertyName": prop.name or "",
                })

    # 2. Past / Vacated tenants (soft-deleted or rejected-after-stay requests, or approved vacate notices)
    seen_vacated_phones: set[str] = set()
    for p_digits, t_reqs in req_by_phone.items():
        if p_digits in seen_active_phones or p_digits in seen_vacated_phones:
            continue
        # Only include vacated/past tenants who actually had a stay, payment, Aadhaar, or vacate notice
        vacated_req = next(
            (
                r for r in t_reqs
                if r.is_deleted
                or bool(r.vacated_date)
                or p_digits in vacate_by_phone
                or (r.status == TenantJoiningRequest.Status.REJECTED and float(r.paid_amount or 0) > 0)
            ),
            None,
        )
        if not vacated_req:
            continue

        seen_vacated_phones.add(p_digits)
        tenant_obj = vacated_req.tenant
        aadhaar_num, front_img, back_img, id_status = _pick_aadhaar_docs(
            t_reqs,
            fallback_num=(tenant_obj.aadhaar_number if tenant_obj else "") or "",
        )
        vac_info = vacate_by_phone.get(p_digits, {})
        fb_date, fb_time, fb_iso = _format_dt_parts(
            vacated_req.vacated_at or vacated_req.updated_at or vacated_req.created_at
        )
        vac_date = vacated_req.vacated_date or vac_info.get("vacatedDate") or fb_date
        vac_time = vacated_req.vacated_time or vac_info.get("vacatedTime") or fb_time

        payments, total_paid, total_refunded, deposit_paid, successful_count = _collect_tenant_payments(
            prop=prop,
            tenant_obj=tenant_obj,
            phone_digits=p_digits,
            prop_transactions=prop_transactions,
            prop_requests=t_reqs,
        )

        vac_check_in_time = str(getattr(vacated_req, "check_in_time", "") or "").strip()
        if not vac_check_in_time and vacated_req.created_at:
            _, vac_check_in_time, _ = _format_dt_parts(vacated_req.created_at)
        vac_ac = "AC" if str(vacated_req.room_ac_type or vac_info.get("roomAcType") or "").strip().upper() == "AC" else "Non-AC"
        vac_sharing = str(vacated_req.sharing or vac_info.get("sharing") or "1 Sharing").strip()

        bed_digits = "".join(filter(str.isdigit, str(vacated_req.bed_number or vac_info.get("bed") or "1")))
        records.append({
            "id": f"vacated-req-{vacated_req.id}",
            "joiningRequestId": str(vacated_req.id),
            "name": (tenant_obj.full_name if tenant_obj else "") or vac_info.get("name") or "Tenant",
            "phone": (tenant_obj.mobile_number if tenant_obj else "") or vac_info.get("phone") or "",
            "floor": 1,
            "floorLabel": vacated_req.floor or vac_info.get("floor") or "Floor 1",
            "roomno": vacated_req.room_number or vac_info.get("room") or "",
            "roomLabel": vacated_req.room_number or vac_info.get("room") or "-",
            "bed": int(bed_digits) if bed_digits else 1,
            "rent": f"{float(vacated_req.monthly_rent or 0):.0f}",
            "checkIn": vacated_req.check_in_date.strftime("%Y-%m-%d") if vacated_req.check_in_date else "",
            "checkInTime": vac_check_in_time,
            "roomAcType": vac_ac,
            "isAc": vac_ac == "AC",
            "sharing": vac_sharing,
            "checkOut": vac_date,
            "status": "Vacated",
            "isBlocked": False,
            "isVacated": True,
            "vacatedDate": vac_date,
            "vacatedTime": vac_time,
            "vacatedAt": vac_info.get("vacatedAt") or fb_iso,
            "aadharId": aadhaar_num,
            "aadhaarFrontImage": front_img,
            "aadhaarBackImage": back_img,
            "idUri": front_img or back_img,
            "idProofStatus": id_status,
            "securityDeposit": float(prop.security_deposit or 0),
            "securityDepositPaid": deposit_paid,
            "totalPaid": total_paid,
            "totalRefunded": total_refunded,
            "paymentCount": len(payments),
            "successfulPaymentCount": successful_count,
            "paymentHistory": payments,
            "propertyId": str(prop.id),
            "propertyName": prop.name or "",
        })

    # Include vacate notices whose joining request was hard-deleted before soft-delete migration
    for p_digits, vac_info in vacate_by_phone.items():
        if p_digits in seen_active_phones or p_digits in seen_vacated_phones:
            continue
        tenant_obj = Tenant.objects.filter(mobile_number__endswith=p_digits).first()
        payments, total_paid, total_refunded, deposit_paid, successful_count = _collect_tenant_payments(
            prop=prop,
            tenant_obj=tenant_obj,
            phone_digits=p_digits,
            prop_transactions=prop_transactions,
            prop_requests=[],
        )
        bed_digits = "".join(filter(str.isdigit, str(vac_info.get("bed") or "1")))
        records.append({
            "id": f"vacated-notice-{p_digits}",
            "joiningRequestId": "",
            "name": vac_info.get("name") or (tenant_obj.full_name if tenant_obj else "Tenant") or "Tenant",
            "phone": vac_info.get("phone") or (tenant_obj.mobile_number if tenant_obj else ""),
            "floor": 1,
            "floorLabel": vac_info.get("floor") or "Floor 1",
            "roomno": vac_info.get("room") or "",
            "roomLabel": vac_info.get("room") or "-",
            "bed": int(bed_digits) if bed_digits else 1,
            "rent": f"{float(prop.basic_rent or 0):.0f}",
            "checkIn": "",
            "checkInTime": "",
            "roomAcType": "AC" if str(vac_info.get("roomAcType") or "").strip().upper() == "AC" else "Non-AC",
            "isAc": str(vac_info.get("roomAcType") or "").strip().upper() == "AC",
            "sharing": vac_info.get("sharing") or "1 Sharing",
            "checkOut": vac_info.get("vacatedDate") or "",
            "status": "Vacated",
            "isBlocked": False,
            "isVacated": True,
            "vacatedDate": vac_info.get("vacatedDate") or "",
            "vacatedTime": vac_info.get("vacatedTime") or "",
            "vacatedAt": vac_info.get("vacatedAt") or "",
            "aadharId": (tenant_obj.aadhaar_number if tenant_obj else "") or "",
            "aadhaarFrontImage": "",
            "aadhaarBackImage": "",
            "idUri": "",
            "idProofStatus": "",
            "securityDeposit": float(prop.security_deposit or 0),
            "securityDepositPaid": deposit_paid,
            "totalPaid": total_paid,
            "totalRefunded": total_refunded,
            "paymentCount": len(payments),
            "successfulPaymentCount": successful_count,
            "paymentHistory": payments,
            "propertyId": str(prop.id),
            "propertyName": prop.name or "",
        })

    return {
        "propertyId": str(prop.id),
        "propertyName": prop.name or "",
        "securityDeposit": float(prop.security_deposit or 0),
        "tenants": records,
    }


def record_owner_tenant_vacate_use_case(
    user: Any,
    data: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Record or update vacatedDate & vacatedTime for a tenant (and optionally vacate/remove from active stay).
    """
    props = _resolve_owner_properties(
        user,
        property_id=data.get("propertyId") or data.get("property_id"),
        property_code=data.get("propertyCode") or data.get("property_code"),
    )
    if not props:
        raise ValidationError("Property not found for owner.")

    prop = props[0]
    now = timezone.now()
    vac_date = str(data.get("vacatedDate") or data.get("vacated_date") or "").strip() or timezone.localdate().strftime("%Y-%m-%d")
    vac_time = str(data.get("vacatedTime") or data.get("vacated_time") or "").strip() or timezone.localtime(now).strftime("%I:%M %p")
    mark_vacated = bool(data.get("markVacated", True))
    req_id = str(data.get("joiningRequestId") or data.get("joining_request_id") or "").strip()
    phone_digits = _digits_last10(data.get("phone") or data.get("mobile") or "")

    qs = TenantJoiningRequest.all_objects.filter(property=prop)
    matched = None
    if req_id:
        try:
            matched = qs.filter(id=uuid.UUID(req_id)).first()
        except (ValueError, TypeError):
            matched = None
    if not matched and phone_digits:
        matched = qs.filter(tenant__mobile_number__endswith=phone_digits).order_by("-updated_at", "-created_at").first()

    if matched:
        update_fields = ["vacated_date", "vacated_time", "vacated_at", "updated_at"]
        matched.vacated_date = vac_date
        matched.vacated_time = vac_time
        matched.vacated_at = now
        if mark_vacated:
            matched.is_deleted = True
            update_fields.append("is_deleted")
        matched.save(update_fields=update_fields)
        if mark_vacated and matched.tenant:
            remove_tenant_from_property_layout(prop, matched.tenant)
            matched.tenant.current_property_name = ""
            matched.tenant.current_room = ""
            matched.tenant.current_bed = ""
            matched.tenant.save(
                update_fields=["current_property_name", "current_room", "current_bed", "updated_at"]
            )
    elif mark_vacated and phone_digits:
        tenant_obj = Tenant.objects.filter(mobile_number__endswith=phone_digits).first()
        if tenant_obj:
            remove_tenant_from_property_layout(prop, tenant_obj)
            tenant_obj.current_property_name = ""
            tenant_obj.current_room = ""
            tenant_obj.current_bed = ""
            tenant_obj.save(
                update_fields=["current_property_name", "current_room", "current_bed", "updated_at"]
            )

    return {
        "vacatedDate": vac_date,
        "vacatedTime": vac_time,
        "vacatedAt": now.isoformat(),
    }


__all__ = [
    "get_owner_tenant_details_use_case",
    "record_owner_tenant_vacate_use_case",
]
