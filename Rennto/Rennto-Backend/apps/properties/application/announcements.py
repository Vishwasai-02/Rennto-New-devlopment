"""Application use cases for Owner & Tenant Property Announcements."""
from __future__ import annotations

import re
import uuid
from typing import Any, Dict, List, Optional

from django.db.models import Q

from apps.owners.models import Owner
from apps.properties.infrastructure.models import Property, PropertyAnnouncement
from shared.exceptions import ResourceNotFoundError, ValidationError


def _is_valid_uuid(value: Any) -> bool:
    try:
        uuid.UUID(str(value))
        return True
    except (ValueError, TypeError, AttributeError):
        return False


def _digits_10(value: Any) -> str:
    digits = "".join(filter(str.isdigit, str(value or "")))
    return digits[-10:] if len(digits) >= 10 else digits


def _resolve_owner(user: Any) -> Owner:
    mobile = getattr(user, "mobile", None) or getattr(user, "mobile_number", None) or ""
    digits = _digits_10(mobile)
    owner = (
        Owner.objects.filter(mobile_number=mobile).first()
        or (Owner.objects.filter(mobile_number__endswith=digits).first() if digits else None)
    )
    if not owner:
        raise ResourceNotFoundError(message="Owner profile not found.")
    return owner


def _resolve_owner_property(owner: Owner, property_id: Optional[str] = None) -> Property:
    from shared.exceptions import AuthorizationError

    qs = Property.objects.filter(owner=owner)
    if property_id:
        if _is_valid_uuid(property_id):
            prop = qs.filter(Q(id=property_id) | Q(property_code=property_id)).first()
            exists_any = Property.objects.filter(Q(id=property_id) | Q(property_code=property_id)).exists()
        else:
            prop = qs.filter(property_code=property_id).first()
            exists_any = Property.objects.filter(property_code=property_id).exists()
        if prop:
            return prop
        if exists_any:
            raise AuthorizationError(message="You do not have permission to manage announcements for this property.")
        raise ResourceNotFoundError(message=f"Property '{property_id}' not found.")

    prop = qs.order_by("-created_at").first()
    if not prop:
        raise ResourceNotFoundError(message="No property found for this owner.")
    return prop


def _audience_matches_floor(target_audience: str, tenant_floor: str) -> bool:
    audience = str(target_audience or "").strip()
    if not audience or audience.lower() in ("all", "all tenants", "all residents"):
        return True
    floor_str = str(tenant_floor or "").strip()
    if not floor_str:
        return True
    if audience.lower() == floor_str.lower():
        return True
    aud_nums = re.findall(r"\d+", audience)
    flr_nums = re.findall(r"\d+", floor_str)
    if "ground" in audience.lower() and ("ground" in floor_str.lower() or flr_nums == ["0"]):
        return True
    if aud_nums and flr_nums:
        return aud_nums[0] == flr_nums[0]
    return audience.lower() in floor_str.lower() or floor_str.lower() in audience.lower()


def serialize_announcement(ann: PropertyAnnouncement) -> Dict[str, Any]:
    return {
        "id": str(ann.id),
        "title": ann.title,
        "message": ann.message,
        "category": ann.category,
        "targetAudience": ann.target_audience,
        "recipientCount": ann.recipient_count,
        "propertyId": str(ann.property_id),
        "propertyName": ann.property.name if ann.property else "",
        "ownerName": ann.owner.full_name if ann.owner and getattr(ann.owner, "full_name", "") else "Property Owner",
        "createdAt": ann.created_at.isoformat() if ann.created_at else "",
    }


def list_owner_announcements_use_case(
    user: Any,
    property_id: Optional[str] = None,
) -> List[Dict[str, Any]]:
    owner = _resolve_owner(user)
    qs = PropertyAnnouncement.objects.filter(owner=owner).select_related("property", "owner")
    if property_id:
        prop_qs = Property.objects.filter(owner=owner)
        if _is_valid_uuid(property_id):
            matched_prop = prop_qs.filter(Q(id=property_id) | Q(property_code=property_id)).first()
        else:
            matched_prop = prop_qs.filter(property_code=property_id).first()
        if matched_prop:
            qs = qs.filter(property=matched_prop)
    return [serialize_announcement(a) for a in qs.order_by("-created_at")]


def create_owner_announcement_use_case(user: Any, data: Dict[str, Any]) -> Dict[str, Any]:
    title = str(data.get("title") or "").strip()
    message = str(data.get("message") or "").strip()
    if not title:
        raise ValidationError(message="Announcement title is required.")
    if not message:
        raise ValidationError(message="Announcement message is required.")

    owner = _resolve_owner(user)
    property_id = str(data.get("propertyId") or data.get("property_id") or "").strip() or None
    prop = _resolve_owner_property(owner, property_id=property_id)

    category = str(data.get("category") or "General Update").strip() or "General Update"
    target_audience = str(
        data.get("targetAudience") or data.get("target_audience") or "All Tenants"
    ).strip() or "All Tenants"
    try:
        recipient_count = max(0, int(data.get("recipientCount") or data.get("recipient_count") or 0))
    except (TypeError, ValueError):
        recipient_count = 0

    ann = PropertyAnnouncement.objects.create(
        property=prop,
        owner=owner,
        title=title[:200],
        message=message,
        category=category[:50],
        target_audience=target_audience[:120],
        recipient_count=recipient_count,
    )
    ann.refresh_from_db()
    return serialize_announcement(ann)


def delete_owner_announcement_use_case(user: Any, announcement_id: str) -> None:
    owner = _resolve_owner(user)
    if not _is_valid_uuid(announcement_id):
        raise ResourceNotFoundError(message="Announcement not found.")
    ann = PropertyAnnouncement.objects.filter(id=announcement_id, owner=owner).first()
    if not ann:
        raise ResourceNotFoundError(message="Announcement not found.")
    ann.soft_delete()


def list_tenant_announcements_use_case(user: Any) -> List[Dict[str, Any]]:
    from apps.bookings.application.joining_requests import get_tenant_active_stay_use_case

    active_stay = get_tenant_active_stay_use_case(user)
    if not active_stay or not active_stay.property_id:
        return []

    qs = (
        PropertyAnnouncement.objects.filter(property_id=active_stay.property_id)
        .select_related("property", "owner")
        .order_by("-created_at")
    )
    tenant_floor = str(active_stay.floor or "").strip()
    return [
        serialize_announcement(a)
        for a in qs
        if _audience_matches_floor(a.target_audience, tenant_floor)
    ]
