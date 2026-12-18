"""Application use cases for Scheduled Visits lifecycle."""
from __future__ import annotations

from datetime import date, datetime, timedelta
from typing import Any, Dict, Optional
from django.db import transaction
from django.db.models import QuerySet

from apps.owners.models import Owner
from apps.properties.models import Property
from apps.tenants.models import Tenant, TenantScheduledVisit
from apps.tenants.repositories import (
    TenantRepository,
    TenantScheduledVisitRepository,
)
from shared.exceptions import (
    AuthorizationError,
    ResourceNotFoundError,
    ValidationError,
)
from shared.utils import normalize_mobile


def _parse_visit_date(raw_date: Any) -> date:
    """Parse various date inputs (friendly labels like 'Today' or ISO date strings)."""
    if isinstance(raw_date, date):
        return raw_date
    if isinstance(raw_date, datetime):
        return raw_date.date()

    val = str(raw_date or "").strip().lower()
    today = date.today()

    if not val or val in ("today", "immediate"):
        return today
    if val == "tomorrow":
        return today + timedelta(days=1)
    if "saturday" in val:
        days_ahead = (5 - today.weekday()) % 7
        return today + timedelta(days=days_ahead if days_ahead > 0 else 7)
    if "sunday" in val:
        days_ahead = (6 - today.weekday()) % 7
        return today + timedelta(days=days_ahead if days_ahead > 0 else 7)
    if "weekend" in val:
        days_ahead = (5 - today.weekday()) % 7
        return today + timedelta(days=days_ahead if days_ahead > 0 else 7)

    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%Y/%m/%d"):
        try:
            return datetime.strptime(str(raw_date).strip(), fmt).date()
        except (ValueError, TypeError):
            continue

    raise ValidationError(message="Please provide a valid visit date in YYYY-MM-DD format.")


def create_scheduled_visit_use_case(user: Optional[Any], data: Dict[str, Any]) -> TenantScheduledVisit:
    """
    Tenant or prospect schedules a guided property walk-through visit.
    Associates property, owner, and optional tenant identity.
    """
    tenant: Optional[Tenant] = None
    if user and getattr(user, "is_authenticated", False):
        tenant = TenantRepository.get_by_user(user)
        if not tenant and hasattr(user, "mobile"):
            tenant = TenantRepository.get_by_mobile(user.mobile)

    prop_id = (
        data.get("propertyId")
        or data.get("property_id")
        or data.get("normalized_property_id")
    )
    property_obj = None
    if prop_id:
        try:
            property_obj = Property.objects.filter(id=prop_id).first()
        except Exception:
            property_obj = None
        if not property_obj:
            property_obj = Property.objects.filter(property_code=prop_id).first()
        if not property_obj:
            property_obj = Property.objects.filter(property_code__iexact=str(prop_id).strip()).first()

    if not property_obj:
        name_candidate = (
            data.get("propertyName")
            or data.get("property_name")
            or data.get("title")
        )
        if name_candidate:
            property_obj = (
                Property.objects.filter(name__iexact=str(name_candidate).strip()).first()
                or Property.objects.filter(name__icontains=str(name_candidate).strip()).first()
            )

    if not property_obj:
        property_obj = Property.objects.filter(status=Property.Status.ACTIVE).first() or Property.objects.first()

    if not property_obj:
        raise ResourceNotFoundError(message="No property found to schedule visit.")

    owner = property_obj.owner
    if not owner and property_obj.owner_id:
        digits = "".join(filter(str.isdigit, str(property_obj.owner_id)))[-10:]
        owner = (
            Owner.objects.filter(mobile_number=property_obj.owner_id).first()
            or Owner.objects.filter(mobile_number__endswith=digits).first()
        )
    if not owner:
        owner = Owner.objects.first()
    if not owner:
        raise ResourceNotFoundError(message="The owner for this property could not be found.")

    visitor_name = (
        data.get("visitorName")
        or data.get("visitor_name")
        or data.get("name")
        or (tenant.full_name if tenant else "")
        or getattr(user, "full_name", "")
        or "Prospect Visitor"
    )

    visitor_phone = (
        data.get("visitorPhone")
        or data.get("visitor_phone")
        or data.get("phone")
        or (tenant.mobile_number if tenant else "")
        or getattr(user, "mobile", "")
        or ""
    )
    if not visitor_phone:
        raise ValidationError(message="Please provide a valid contact phone number for the visit.")

    visitor_phone = normalize_mobile(visitor_phone)

    raw_date = (
        data.get("visitDate")
        or data.get("visit_date")
        or data.get("selectedDay")
        or data.get("selectedDate")
    )
    parsed_date = _parse_visit_date(raw_date)
    if parsed_date < date.today():
        raise ValidationError(message="Visit date cannot be in the past.")

    time_slot = (
        data.get("timeSlot")
        or data.get("time_slot")
        or data.get("selectedSlot")
        or "Evening (5 - 8 PM)"
    )

    sharing = data.get("sharingPreference") or data.get("sharing") or data.get("selectedSharing") or ""
    ac_pref_raw = data.get("acPreference") or data.get("isAcSelected")
    if isinstance(ac_pref_raw, bool):
        ac_pref = "AC" if ac_pref_raw else "Non-AC"
    else:
        ac_pref = str(ac_pref_raw or "Non-AC").strip()

    notes = data.get("notes") or ""

    with transaction.atomic():
        visit = TenantScheduledVisitRepository.create_visit(
            property_obj=property_obj,
            owner=owner,
            tenant=tenant,
            visitor_name=visitor_name,
            visitor_phone=visitor_phone,
            visit_date=parsed_date,
            time_slot=time_slot,
            sharing_preference=sharing,
            ac_preference=ac_pref,
            notes=notes,
        )

    return visit


def get_tenant_scheduled_visits_use_case(user: Any, status: Optional[str] = None) -> QuerySet[TenantScheduledVisit]:
    """Retrieve scheduled visits for the authenticated tenant."""
    tenant = TenantRepository.get_by_user(user)
    if not tenant and hasattr(user, "mobile"):
        tenant = TenantRepository.get_by_mobile(user.mobile)
    if not tenant:
        return TenantScheduledVisit.objects.none()
    return TenantScheduledVisitRepository.filter_by_tenant(tenant, status=status)


def get_owner_scheduled_visits_use_case(
    user: Any,
    status: Optional[str] = None,
    visit_date: Optional[Any] = None,
) -> QuerySet[TenantScheduledVisit]:
    """Retrieve scheduled visits for the authenticated owner's properties."""
    owner = Owner.objects.filter(user=user).first()
    if not owner and hasattr(user, "mobile"):
        owner = Owner.objects.filter(mobile_number=user.mobile).first()
        if not owner and user.mobile:
            digits = "".join(filter(str.isdigit, str(user.mobile)))[-10:]
            owner = Owner.objects.filter(mobile_number__endswith=digits).first()
    if not owner:
        owner = Owner.objects.first()
    if not owner:
        return TenantScheduledVisit.objects.none()
    return TenantScheduledVisitRepository.filter_by_owner(
        owner,
        status=status,
        visit_date=visit_date,
        user=user,
    )


def update_scheduled_visit_status_use_case(
    user: Any,
    visit_id: str,
    new_status: str,
    admin_note: str = "",
) -> TenantScheduledVisit:
    """Owner marks scheduled visit as Completed, Cancelled, or No Show."""
    owner = Owner.objects.filter(user=user).first()
    if not owner and hasattr(user, "mobile"):
        owner = Owner.objects.filter(mobile_number=user.mobile).first()
    if not owner:
        raise AuthorizationError(message="Only property owners are authorized to perform this action.")

    visit = TenantScheduledVisitRepository.get_by_id(visit_id)
    if not visit:
        raise ResourceNotFoundError(message="Scheduled visit record not found.")

    if visit.owner_id != owner.id and visit.owner.mobile_number != owner.mobile_number:
        raise AuthorizationError(message="You are not authorized to manage visits for this property.")

    clean_status = str(new_status or "").strip().upper()
    if clean_status in ("COMPLETED", "COMPLETE"):
        visit.status = TenantScheduledVisit.Status.COMPLETED
    elif clean_status in ("CANCELLED", "CANCEL", "REJECTED"):
        visit.status = TenantScheduledVisit.Status.CANCELLED
    elif clean_status in ("NO_SHOW", "NO SHOW", "NOSHOW"):
        visit.status = TenantScheduledVisit.Status.NO_SHOW
    elif clean_status in ("SCHEDULED", "PENDING", "ACTIVE"):
        visit.status = TenantScheduledVisit.Status.SCHEDULED
    else:
        raise ValidationError(message=f"Invalid visit status '{new_status}'.")

    if admin_note:
        visit.admin_note = admin_note

    with transaction.atomic():
        visit.save(update_fields=["status", "admin_note", "updated_at"])

    return visit


def cancel_tenant_scheduled_visit_use_case(
    user: Any,
    visit_id: str,
    reason: str = "",
) -> TenantScheduledVisit:
    """Tenant cancels their scheduled visit."""
    tenant = TenantRepository.get_by_user(user)
    if not tenant and hasattr(user, "mobile"):
        tenant = TenantRepository.get_by_mobile(user.mobile)
    if not tenant:
        raise AuthorizationError(message="Tenant profile not found.")

    visit = TenantScheduledVisitRepository.get_by_id(visit_id)
    if not visit:
        raise ResourceNotFoundError(message="Scheduled visit record not found.")

    if visit.tenant_id != tenant.id and visit.tenant.mobile_number != tenant.mobile_number:
        raise AuthorizationError(message="You are not authorized to cancel this visit.")

    with transaction.atomic():
        visit.status = TenantScheduledVisit.Status.CANCELLED
        if reason:
            visit.notes = f"{visit.notes} | Cancelled by visitor: {reason}".strip(" |")
        visit.save(update_fields=["status", "notes", "updated_at"])

    return visit


def reschedule_tenant_scheduled_visit_use_case(
    user: Any,
    visit_id: str,
    data: Dict[str, Any],
) -> TenantScheduledVisit:
    """Tenant reschedules their visit to a new date and time slot."""
    tenant = TenantRepository.get_by_user(user)
    if not tenant and hasattr(user, "mobile"):
        tenant = TenantRepository.get_by_mobile(user.mobile)
    if not tenant:
        raise AuthorizationError(message="Tenant profile not found.")

    visit = TenantScheduledVisitRepository.get_by_id(visit_id)
    if not visit:
        raise ResourceNotFoundError(message="Scheduled visit record not found.")

    if visit.tenant_id != tenant.id and visit.tenant.mobile_number != tenant.mobile_number:
        raise AuthorizationError(message="You are not authorized to reschedule this visit.")

    raw_date = (
        data.get("visitDate")
        or data.get("visit_date")
        or data.get("selectedDay")
        or data.get("selectedDate")
    )
    if raw_date:
        parsed_date = _parse_visit_date(raw_date)
        if parsed_date < date.today():
            raise ValidationError(message="Visit date cannot be in the past.")
        visit.visit_date = parsed_date

    time_slot = (
        data.get("timeSlot")
        or data.get("time_slot")
        or data.get("selectedSlot")
    )
    if time_slot:
        visit.time_slot = time_slot

    sharing = data.get("sharingPreference") or data.get("sharing") or data.get("selectedSharing")
    if sharing:
        visit.sharing_preference = sharing

    ac_pref_raw = data.get("acPreference") or data.get("isAcSelected")
    if ac_pref_raw is not None:
        if isinstance(ac_pref_raw, bool):
            visit.ac_preference = "AC" if ac_pref_raw else "Non-AC"
        else:
            visit.ac_preference = str(ac_pref_raw).strip()

    notes = data.get("notes")
    if notes:
        visit.notes = notes

    # Rescheduling restores status to SCHEDULED
    visit.status = TenantScheduledVisit.Status.SCHEDULED

    with transaction.atomic():
        visit.save(
            update_fields=[
                "visit_date",
                "time_slot",
                "sharing_preference",
                "ac_preference",
                "notes",
                "status",
                "updated_at",
            ]
        )

    return visit


__all__ = [
    "create_scheduled_visit_use_case",
    "get_tenant_scheduled_visits_use_case",
    "get_owner_scheduled_visits_use_case",
    "update_scheduled_visit_status_use_case",
    "cancel_tenant_scheduled_visit_use_case",
    "reschedule_tenant_scheduled_visit_use_case",
]

