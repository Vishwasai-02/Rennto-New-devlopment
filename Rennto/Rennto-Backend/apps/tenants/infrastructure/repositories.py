"""Repository for Tenant domain aggregate."""
from __future__ import annotations

from typing import Any, Dict, Optional
from django.db.models import QuerySet
from apps.tenants.infrastructure.models import (
    Tenant,
    TenantJoiningRequest,
    TenantScheduledVisit,
)


class TenantRepository:
    """Data access layer for Tenant aggregate."""

    @staticmethod
    def get_by_mobile(mobile: str) -> Optional[Tenant]:
        digits = "".join(filter(str.isdigit, str(mobile or "")))
        phone_10 = digits[-10:] if len(digits) >= 10 else digits
        return (
            Tenant.objects.filter(mobile_number=mobile).first()
            or (Tenant.objects.filter(mobile_number__endswith=phone_10).first() if phone_10 else None)
        )

    @staticmethod
    def get_by_user(user: Any) -> Optional[Tenant]:
        return Tenant.objects.select_related("user").filter(user=user).first()

    @staticmethod
    def create_tenant(
        user: Any,
        mobile_number: str,
        full_name: str = "",
        emergency_contact: str = "",
    ) -> Tenant:
        existing = Tenant.objects.filter(user=user).first() or Tenant.objects.filter(mobile_number=mobile_number).first()
        if existing:
            if full_name:
                existing.full_name = full_name
            if emergency_contact:
                existing.emergency_contact = emergency_contact
            existing.save()
            return existing
        return Tenant.objects.create(
            user=user,
            mobile_number=mobile_number,
            full_name=full_name,
            emergency_contact=emergency_contact,
        )

    @staticmethod
    def update_profile(tenant: Tenant, update_data: Dict[str, Any]) -> Tenant:
        field_map = {
            "fullName": "full_name",
            "full_name": "full_name",
            "name": "full_name",
            "emergencyContact": "emergency_contact",
            "emergency_contact": "emergency_contact",
            "profileImage": "profile_image",
            "profile_image": "profile_image",
            "image": "profile_image",
            "gender": "gender",
            "permanentAddress": "permanent_address",
            "permanent_address": "permanent_address",
            "address": "permanent_address",
            "occupation": "occupation",
            "aadhaarNumber": "aadhaar_number",
            "aadhaar_number": "aadhaar_number",
            "aadharNumber": "aadhaar_number",
            "aadhar_number": "aadhaar_number",
            "currentPropertyName": "current_property_name",
            "current_property_name": "current_property_name",
            "currentRoom": "current_room",
            "current_room": "current_room",
            "currentBed": "current_bed",
            "current_bed": "current_bed",
            "status": "status",
        }
        fields_to_update = ["updated_at"]
        for key, value in update_data.items():
            model_field = field_map.get(key)
            if model_field and value is not None:
                setattr(tenant, model_field, value)
                fields_to_update.append(model_field)
        tenant.save(update_fields=list(set(fields_to_update)))
        return tenant


class TenantJoiningRequestRepository:
    """Data access layer for TenantJoiningRequest entity."""

    @staticmethod
    def create_request(
        tenant: Tenant,
        property_obj: Any,
        owner: Any,
        check_in_date: Any,
        check_in_time: str = "",
        room_ac_type: str = "Non-AC",
        sharing: str = "1 Sharing",
        monthly_rent: Any = 0.00,
        status: str = TenantJoiningRequest.Status.PENDING,
        admin_note: str = "",
        category: str = TenantJoiningRequest.Category.NEW_TENANT,
        floor: str = "",
        room_number: str = "",
        bed_number: str = "",
        aadhaar_number: str = "",
        aadhaar_front_image: str = "",
        aadhaar_back_image: str = "",
        payment_proof_image: str = "",
        id_proof_status: str = TenantJoiningRequest.IDProofStatus.NOT_SUBMITTED,
    ) -> TenantJoiningRequest:
        return TenantJoiningRequest.objects.create(
            tenant=tenant,
            property=property_obj,
            owner=owner,
            check_in_date=check_in_date,
            check_in_time=check_in_time,
            room_ac_type=room_ac_type,
            sharing=sharing,
            monthly_rent=monthly_rent,
            status=status,
            admin_note=admin_note,
            category=category,
            floor=floor,
            room_number=room_number,
            bed_number=bed_number,
            aadhaar_number=aadhaar_number,
            aadhaar_front_image=aadhaar_front_image,
            aadhaar_back_image=aadhaar_back_image,
            payment_proof_image=payment_proof_image,
            id_proof_status=id_proof_status,
        )

    @staticmethod
    def get_by_id(request_id: Any) -> Optional[TenantJoiningRequest]:
        try:
            return (
                TenantJoiningRequest.objects.select_related("tenant", "property", "owner")
                .filter(id=request_id)
                .first()
            )
        except Exception:
            return None

    @staticmethod
    def filter_by_tenant(tenant: Tenant, status: Optional[str] = None) -> QuerySet[TenantJoiningRequest]:
        qs = (
            TenantJoiningRequest.objects.select_related("tenant", "property", "owner")
            .filter(tenant=tenant)
            .order_by("-created_at")
        )
        if status:
            qs = qs.filter(status__iexact=status.strip())
        return qs

    @staticmethod
    def filter_by_owner(
        owner: Any,
        status: Optional[str] = None,
        user: Any = None,
    ) -> QuerySet[TenantJoiningRequest]:
        from django.db.models import Q

        digits = "".join(filter(str.isdigit, str(getattr(owner, "mobile_number", ""))))[-10:]
        user_digits = "".join(filter(str.isdigit, str(getattr(user, "mobile", "") or "")))[-10:]
        q_filter = Q(owner=owner) | Q(property__owner=owner)
        if user and getattr(user, "is_authenticated", False):
            q_filter |= Q(owner__user=user) | Q(property__owner__user=user)
        for phone_digits in {d for d in (digits, user_digits) if d}:
            q_filter |= Q(owner__mobile_number__endswith=phone_digits) | Q(
                property__owner__mobile_number__endswith=phone_digits
            )

        qs = (
            TenantJoiningRequest.objects.select_related("tenant", "property", "owner")
            .filter(q_filter)
            .distinct()
            .order_by("-created_at")
        )
        if status:
            qs = qs.filter(status__iexact=status.strip())
        return qs

    @staticmethod
    def has_pending_request(tenant: Tenant, property_obj: Any) -> bool:
        return TenantJoiningRequest.objects.filter(
            tenant=tenant,
            property=property_obj,
            status=TenantJoiningRequest.Status.PENDING,
        ).exists()


class TenantScheduledVisitRepository:
    """Encapsulates data-access logic for TenantScheduledVisit entity."""

    @staticmethod
    def get_by_id(visit_id: str) -> Optional[TenantScheduledVisit]:
        return (
            TenantScheduledVisit.objects.select_related("tenant", "property", "owner")
            .filter(id=visit_id)
            .first()
        )

    @staticmethod
    def create_visit(
        property_obj: Any,
        owner: Any,
        visitor_name: str,
        visitor_phone: str,
        visit_date: Any,
        time_slot: str,
        tenant: Optional[Tenant] = None,
        sharing_preference: str = "",
        ac_preference: str = "Non-AC",
        notes: str = "",
    ) -> TenantScheduledVisit:
        return TenantScheduledVisit.objects.create(
            property=property_obj,
            owner=owner,
            tenant=tenant,
            visitor_name=visitor_name,
            visitor_phone=visitor_phone,
            visit_date=visit_date,
            time_slot=time_slot,
            sharing_preference=sharing_preference,
            ac_preference=ac_preference,
            status=TenantScheduledVisit.Status.SCHEDULED,
            notes=notes,
        )

    @staticmethod
    def filter_by_tenant(tenant: Tenant, status: Optional[str] = None) -> QuerySet[TenantScheduledVisit]:
        qs = (
            TenantScheduledVisit.objects.select_related("tenant", "property", "owner")
            .filter(tenant=tenant)
            .order_by("visit_date", "-created_at")
        )
        if status:
            qs = qs.filter(status__iexact=status.strip())
        return qs

    @staticmethod
    def filter_by_owner(
        owner: Any,
        status: Optional[str] = None,
        visit_date: Optional[Any] = None,
        user: Any = None,
    ) -> QuerySet[TenantScheduledVisit]:
        from django.db.models import Q
        digits = "".join(filter(str.isdigit, str(getattr(owner, "mobile_number", ""))))[-10:]
        user_digits = "".join(filter(str.isdigit, str(getattr(user, "mobile", "") or "")))[-10:]
        q_filter = Q(owner=owner)
        if user and getattr(user, "is_authenticated", False):
            q_filter |= Q(owner__user=user) | Q(property__owner__user=user)
        for phone_digits in {d for d in (digits, user_digits) if d}:
            q_filter |= Q(owner__mobile_number__endswith=phone_digits)
            q_filter |= Q(property__owner__mobile_number__endswith=phone_digits)
        if hasattr(owner, "id"):
            q_filter |= Q(property__owner=owner)

        qs = (
            TenantScheduledVisit.objects.select_related("tenant", "property", "owner")
            .filter(q_filter)
            .distinct()
            .order_by("visit_date", "-created_at")
        )
        if status:
            qs = qs.filter(status__iexact=status.strip())
        if visit_date:
            qs = qs.filter(visit_date=visit_date)
        return qs


__all__ = ["TenantRepository", "TenantJoiningRequestRepository", "TenantScheduledVisitRepository"]

