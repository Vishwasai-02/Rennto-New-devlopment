"""Domain services for Owner and Tenant registration and onboarding."""
from __future__ import annotations

from typing import Any, Dict
from apps.identity.infrastructure.repositories import OutboxRepository
from apps.owners.events import OwnerRegistered, OwnerVerified
from apps.owners.models import Owner
from apps.owners.repositories import OwnerRepository
from apps.tenants.events import TenantRegistered, TenantVerified
from apps.tenants.models import Tenant, TenantJoiningRequest
from apps.tenants.repositories import TenantRepository
from shared.exceptions import ResourceNotFoundError


def register_tenant_use_case(
    user: Any,
    mobile_number: str,
    full_name: str = "",
    emergency_contact: str = "",
    **kwargs: Any,
) -> Tenant:
    """Create Tenant profile linked to User and record domain event in outbox."""
    resolved_contact = emergency_contact or kwargs.get("emergencyContact", "")
    resolved_name = full_name or kwargs.get("name", "")
    tenant = TenantRepository.create_tenant(
        user=user,
        mobile_number=mobile_number,
        full_name=resolved_name,
        emergency_contact=resolved_contact,
    )
    event = TenantRegistered(
        tenant_id=str(tenant.id),
        mobile_number=mobile_number,
        user_id=str(user.id),
    )
    OutboxRepository.record_event(
        event_name="TenantRegistered",
        aggregate_type="Tenant",
        aggregate_id=str(tenant.id),
        payload=event.to_dict(),
    )
    return tenant


def verify_tenant_use_case(tenant: Tenant) -> Tenant:
    """Mark tenant profile as verified."""
    tenant.is_verified = True
    tenant.save(update_fields=["is_verified", "updated_at"])
    event = TenantVerified(
        tenant_id=str(tenant.id),
        mobile_number=tenant.mobile_number,
    )
    OutboxRepository.record_event(
        event_name="TenantVerified",
        aggregate_type="Tenant",
        aggregate_id=str(tenant.id),
        payload=event.to_dict(),
    )
    return tenant


def get_tenant_profile_use_case(user: Any) -> Tenant:
    """Fetch authenticated tenant profile or auto-create if not exists."""
    tenant = TenantRepository.get_by_user(user)
    if not tenant:
        mobile = getattr(user, "mobile", "")
        tenant = TenantRepository.get_by_mobile(mobile)
        if tenant and not tenant.user:
            tenant.user = user
            tenant.save(update_fields=["user"])

    if not tenant:
        mobile = getattr(user, "mobile", "")
        if not mobile:
            raise ResourceNotFoundError(message="Tenant profile not found for this account.")
        tenant = TenantRepository.create_tenant(
            user=user,
            mobile_number=mobile,
            full_name=getattr(user, "name", "") or getattr(user, "full_name", "") or "",
        )

    # Dynamically populate stay & ID details from latest approved joining request if not set
    try:
        latest_approved = (
            TenantJoiningRequest.objects.filter(
                tenant=tenant,
                status="Approved",
            )
            .select_related("property")
            .order_by("-updated_at")
            .first()
        )
        if latest_approved:
            updated_fields = []
            if not tenant.current_property_name and latest_approved.property:
                tenant.current_property_name = latest_approved.property.name
                updated_fields.append("current_property_name")
            if not tenant.current_room and latest_approved.room_number:
                tenant.current_room = latest_approved.room_number
                updated_fields.append("current_room")
            if not tenant.current_bed and latest_approved.bed_number:
                tenant.current_bed = latest_approved.bed_number
                updated_fields.append("current_bed")
            if not tenant.aadhaar_number and latest_approved.aadhaar_number:
                tenant.aadhaar_number = latest_approved.aadhaar_number
                updated_fields.append("aadhaar_number")
            if not tenant.is_verified and latest_approved.id_proof_status == "Approved":
                tenant.is_verified = True
                updated_fields.append("is_verified")
            if updated_fields:
                tenant.save(update_fields=updated_fields)
    except Exception:
        pass

    return tenant


def update_tenant_profile_use_case(user: Any, data: Dict[str, Any]) -> Tenant:
    """Update authenticated tenant profile."""
    tenant = get_tenant_profile_use_case(user)
    return TenantRepository.update_profile(tenant, data)


def register_owner_use_case(
    user: Any,
    mobile_number: str,
    full_name: str = "",
    id_type: str = "",
    id_number: str = "",
    profile_image: str = "",
    **kwargs: Any,
) -> Owner:
    """Create Owner profile linked to User with ID proof fields."""
    resolved_id_type = id_type or kwargs.get("selectedIdType", "") or kwargs.get("idType", "")
    resolved_id_number = id_number or kwargs.get("idNumber", "")
    resolved_name = full_name or kwargs.get("ownerName", "") or kwargs.get("name", "")
    resolved_image = (
        profile_image
        or kwargs.get("profile_image", "")
        or kwargs.get("profileImage", "")
        or kwargs.get("coverImage", "")
        or kwargs.get("cover_image", "")
    )

    owner = OwnerRepository.create_owner(
        user=user,
        mobile_number=mobile_number,
        full_name=resolved_name,
        id_type=resolved_id_type,
        id_number=resolved_id_number,
        profile_image=resolved_image,
        status=Owner.Status.UNDER_REVIEW,
    )
    event = OwnerRegistered(
        owner_id=str(owner.id),
        mobile_number=mobile_number,
        user_id=str(user.id),
    )
    OutboxRepository.record_event(
        event_name="OwnerRegistered",
        aggregate_type="Owner",
        aggregate_id=str(owner.id),
        payload=event.to_dict(),
    )
    return owner


def verify_owner_use_case(owner: Owner) -> Owner:
    """Mark owner profile as verified and activate any initial DRAFT properties."""
    from apps.properties.models import Property

    verified_owner = OwnerRepository.mark_verified(owner)
    Property.objects.filter(
        owner=verified_owner,
        status=Property.Status.DRAFT,
    ).update(status=Property.Status.ACTIVE)
    event = OwnerVerified(
        owner_id=str(verified_owner.id),
        mobile_number=verified_owner.mobile_number,
    )
    OutboxRepository.record_event(
        event_name="OwnerVerified",
        aggregate_type="Owner",
        aggregate_id=str(verified_owner.id),
        payload=event.to_dict(),
    )
    return verified_owner


def get_owner_profile_use_case(user: Any) -> Owner:
    """Fetch authenticated owner profile."""
    owner = OwnerRepository.get_by_user(user)
    if not owner:
        raise ResourceNotFoundError(message="Owner profile not found for this account.")
    return owner


def update_owner_profile_use_case(user: Any, data: Dict[str, Any]) -> Owner:
    """Update authenticated owner profile."""
    owner = get_owner_profile_use_case(user)
    return OwnerRepository.update_profile(owner, data)
