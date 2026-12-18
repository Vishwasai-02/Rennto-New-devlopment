"""Application use cases for Tenant maintenance & hostel issues."""
from __future__ import annotations

from datetime import timedelta
from typing import Any, Dict, Optional, Tuple
from django.db.models import Q, QuerySet
from django.utils import timezone

from apps.bookings.application.joining_requests import get_tenant_active_stay_use_case
from apps.owners.models import Owner
from apps.properties.models import Property
from apps.registration.services import get_tenant_profile_use_case
from apps.tenants.models import Tenant, TenantIssue, TenantJoiningRequest
from apps.tenants.repositories import TenantRepository
from shared.exceptions import (
    AuthorizationError,
    ResourceNotFoundError,
    ValidationError,
)


def _first_str(*values: Any) -> str:
    """Return the first non-empty stripped string from candidate values."""
    for val in values:
        cleaned = str(val or "").strip()
        if cleaned:
            return cleaned
    return ""


def _resolve_tenant(user: Any) -> Tenant:
    tenant = TenantRepository.get_by_user(user)
    if tenant:
        return tenant

    mobile = getattr(user, "mobile", None)
    if mobile:
        digits = "".join(filter(str.isdigit, str(mobile)))[-10:]
        tenant = Tenant.objects.filter(mobile_number=mobile).first() or (
            Tenant.objects.filter(mobile_number__endswith=digits).first() if digits else None
        )
    return tenant or get_tenant_profile_use_case(user)


def _resolve_owner(user: Any) -> Owner:
    owner = Owner.objects.filter(user=user).first()
    if owner:
        return owner

    mobile = getattr(user, "mobile", None)
    if mobile:
        owner = Owner.objects.filter(mobile_number=mobile).first()
        if not owner:
            digits = "".join(filter(str.isdigit, str(mobile)))[-10:]
            if digits:
                owner = Owner.objects.filter(mobile_number__endswith=digits).first()
    if not owner:
        raise ResourceNotFoundError("Owner profile not found.")
    return owner


def _owner_scope_q(owner: Owner, user: Any = None) -> Q:
    """Match records owned directly by Owner, their user, or attached to any of their properties."""
    digits = "".join(filter(str.isdigit, str(getattr(owner, "mobile_number", ""))))[-10:]
    user_digits = "".join(filter(str.isdigit, str(getattr(user, "mobile", "") or "")))[-10:]
    q_filter = Q(owner=owner) | Q(property__owner=owner)
    if user and getattr(user, "is_authenticated", False):
        q_filter |= Q(owner__user=user) | Q(property__owner__user=user)
    for phone_digits in {d for d in (digits, user_digits) if d}:
        q_filter |= Q(owner__mobile_number__endswith=phone_digits) | Q(
            property__owner__mobile_number__endswith=phone_digits
        )
    return q_filter


def _resolve_stay_target(
    user: Any,
    tenant: Tenant,
    requested_property_id: Optional[str],
) -> Tuple[Property, Owner, str, str, str]:
    """Resolve (property, owner, room, floor, bed) for the tenant's joined hostel."""
    if requested_property_id:
        stay = (
            TenantJoiningRequest.objects.filter(
                tenant=tenant,
                property_id=requested_property_id,
                status=TenantJoiningRequest.Status.APPROVED,
            )
            .select_related("property", "owner")
            .order_by("-updated_at", "-created_at")
            .first()
        )
        if not stay:
            raise AuthorizationError(
                "You can only raise issues for a hostel you have joined."
            )
        return stay.property, stay.owner, stay.room_number, stay.floor, stay.bed_number

    active_stay = get_tenant_active_stay_use_case(user)
    if active_stay:
        return (
            active_stay.property,
            active_stay.owner,
            active_stay.room_number,
            active_stay.floor,
            active_stay.bed_number,
        )

    prop_name = (tenant.current_property_name or "").strip()
    fallback_prop = (
        Property.objects.filter(name__iexact=prop_name).select_related("owner").first()
        if prop_name
        else None
    )
    if not fallback_prop or not fallback_prop.owner:
        raise ValidationError("You must have an active hostel stay to raise an issue.")

    return fallback_prop, fallback_prop.owner, tenant.current_room, "", tenant.current_bed


def create_tenant_issue_use_case(user: Any, data: Dict[str, Any]) -> TenantIssue:
    """
    Create a maintenance/hostel issue raised by a joined tenant.
    Strictly routes the issue to the specific hostel (Property) and its Owner.
    """
    title = _first_str(data.get("title"))
    if not title:
        raise ValidationError("Issue title is required.")

    tenant = _resolve_tenant(user)
    prop, owner, stay_room, stay_floor, stay_bed = _resolve_stay_target(
        user=user,
        tenant=tenant,
        requested_property_id=data.get("propertyId") or data.get("property_id"),
    )

    return TenantIssue.objects.create(
        tenant=tenant,
        property=prop,
        owner=owner,
        title=title,
        description=_first_str(data.get("description")),
        category=_first_str(data.get("category")) or "Maintenance",
        severity=data.get("severity") or TenantIssue.Severity.MEDIUM,
        status=TenantIssue.Status.PENDING,
        room_number=_first_str(data.get("roomNo"), data.get("roomNumber"), data.get("room_number"), stay_room, tenant.current_room),
        floor=_first_str(data.get("floorNo"), data.get("floor"), stay_floor),
        bed_number=_first_str(data.get("bedNo"), data.get("bedNumber"), data.get("bed_number"), stay_bed, tenant.current_bed),
        image_url=_first_str(data.get("imageUri"), data.get("imageUrl"), data.get("image_url")),
        is_read=False,
    )


def get_tenant_issues_use_case(
    user: Any,
    status: Optional[str] = None,
) -> QuerySet[TenantIssue]:
    """List issues raised by the authenticated tenant."""
    tenant = _resolve_tenant(user)
    qs = (
        TenantIssue.objects.filter(tenant=tenant)
        .exclude(category__startswith="STAY_REQ::")
        .select_related("property", "owner", "tenant")
        .order_by("-created_at")
    )
    return qs.filter(status=status) if status else qs


def delete_tenant_issue_use_case(user: Any, issue_id: str) -> None:
    """Allow a tenant to withdraw/delete their own issue."""
    tenant = _resolve_tenant(user)
    issue = TenantIssue.objects.filter(id=issue_id, tenant=tenant).first()
    if not issue:
        raise ResourceNotFoundError("Issue not found.")
    issue.delete()


def reopen_tenant_issue_use_case(user: Any, issue_id: str) -> TenantIssue:
    """Allow a tenant to reopen their resolved issue within 1 hour of resolution."""
    tenant = _resolve_tenant(user)
    issue = (
        TenantIssue.objects.filter(id=issue_id, tenant=tenant)
        .exclude(category__startswith="STAY_REQ::")
        .select_related("property", "owner", "tenant")
        .first()
    )
    if not issue:
        raise ResourceNotFoundError("Issue not found.")
    if issue.status != TenantIssue.Status.COMPLETED:
        raise ValidationError("Only resolved issues can be reopened.")

    _validate_status_transition(issue, TenantIssue.Status.PENDING)
    issue.status = TenantIssue.Status.PENDING
    issue.resolved_at = None
    issue.is_read = False
    issue.save(update_fields=["status", "resolved_at", "is_read", "updated_at"])
    return issue


def get_owner_issues_use_case(
    user: Any,
    status: Optional[str] = None,
    property_id: Optional[str] = None,
) -> QuerySet[TenantIssue]:
    """List issues received by the authenticated owner across their properties (or one property)."""
    owner = _resolve_owner(user)
    filters: Dict[str, Any] = {}
    if property_id:
        filters["property_id"] = property_id
    if status:
        filters["status"] = status
    return (
        TenantIssue.objects.filter(_owner_scope_q(owner, user), **filters)
        .exclude(category__startswith="STAY_REQ::")
        .select_related("property", "owner", "tenant")
        .distinct()
        .order_by("-created_at")
    )


def _validate_status_transition(issue: TenantIssue, new_status: str) -> None:
    valid_statuses = {c[0] for c in TenantIssue.Status.choices}
    if new_status not in valid_statuses:
        raise ValidationError(f"Invalid issue status: {new_status}")

    is_reopening = (
        issue.status == TenantIssue.Status.COMPLETED
        and new_status != TenantIssue.Status.COMPLETED
    )
    if (
        is_reopening
        and issue.resolved_at is not None
        and (timezone.now() - issue.resolved_at) > timedelta(hours=1)
    ):
        raise ValidationError(
            "Issues can only be reopened within 1 hour of being resolved."
        )


def update_owner_issue_status_use_case(
    user: Any,
    issue_id: str,
    new_status: Optional[str] = None,
    owner_note: Optional[str] = None,
    is_read: Optional[bool] = None,
) -> TenantIssue:
    """Update status, owner note, or read state on an issue belonging to the owner."""
    owner = _resolve_owner(user)
    issue = (
        TenantIssue.objects.filter(_owner_scope_q(owner, user), id=issue_id)
        .select_related("property", "owner", "tenant")
        .first()
    )
    if not issue:
        raise ResourceNotFoundError("Issue not found for this owner.")

    update_fields = ["updated_at"]
    if new_status is not None:
        _validate_status_transition(issue, new_status)
        issue.status = new_status
        issue.resolved_at = (
            timezone.now() if new_status == TenantIssue.Status.COMPLETED else None
        )
        update_fields.extend(["status", "resolved_at"])

    if owner_note is not None:
        issue.owner_note = owner_note
        update_fields.append("owner_note")

    if is_read is not None or new_status is not None:
        issue.is_read = bool(is_read) if is_read is not None else True
        update_fields.append("is_read")

    issue.save(update_fields=update_fields)
    return issue


def mark_owner_issues_read_use_case(
    user: Any,
    issue_id: Optional[str] = None,
) -> int:
    """Mark a single issue or all issues for the owner as read."""
    owner = _resolve_owner(user)
    filters: Dict[str, Any] = {"is_read": False}
    if issue_id:
        filters["id"] = issue_id
    return TenantIssue.objects.filter(_owner_scope_q(owner, user), **filters).update(is_read=True)
