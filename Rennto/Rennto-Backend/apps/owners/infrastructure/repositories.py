"""Repository for Owner domain aggregate."""
from __future__ import annotations

from typing import Any, Dict, Optional
from apps.owners.infrastructure.models import Owner


class OwnerRepository:
    """Data access layer for Owner aggregate."""

    @staticmethod
    def get_by_mobile(mobile: str) -> Optional[Owner]:
        digits = "".join(filter(str.isdigit, str(mobile or "")))
        phone_10 = digits[-10:] if len(digits) >= 10 else digits
        return (
            Owner.objects.filter(mobile_number=mobile).first()
            or (Owner.objects.filter(owner_id=phone_10).first() if phone_10 else None)
            or (Owner.objects.filter(mobile_number__endswith=phone_10).first() if phone_10 else None)
        )

    @staticmethod
    def get_by_owner_id(owner_id: str) -> Optional[Owner]:
        digits = "".join(filter(str.isdigit, str(owner_id or "")))
        phone_10 = digits[-10:] if len(digits) >= 10 else digits
        return (
            Owner.objects.filter(owner_id=phone_10).first()
            or (Owner.objects.filter(mobile_number__endswith=phone_10).first() if phone_10 else None)
        )

    @staticmethod
    def get_by_user(user: Any) -> Optional[Owner]:
        return Owner.objects.select_related("user").filter(user=user).first()

    @staticmethod
    def create_owner(
        user: Any,
        mobile_number: str,
        full_name: str = "",
        id_type: str = "",
        id_number: str = "",
        profile_image: str = "",
        status: str = Owner.Status.UNDER_REVIEW,
    ) -> Owner:
        existing = Owner.objects.filter(user=user).first() or Owner.objects.filter(mobile_number=mobile_number).first()
        if existing:
            if full_name:
                existing.full_name = full_name
            if id_type:
                existing.id_type = id_type
            if id_number:
                existing.id_number = id_number
            if profile_image:
                existing.profile_image = profile_image
            existing.save()
            return existing
        return Owner.objects.create(
            user=user,
            mobile_number=mobile_number,
            full_name=full_name,
            id_type=id_type,
            id_number=id_number,
            profile_image=profile_image,
            status=status,
        )

    @staticmethod
    def update_profile(owner: Owner, update_data: Dict[str, Any]) -> Owner:
        field_map = {
            "fullName": "full_name",
            "full_name": "full_name",
            "name": "full_name",
            "emergencyContact": "emergency_contact",
            "emergency_contact": "emergency_contact",
            "kycStatus": "kyc_status",
            "kyc_status": "kyc_status",
            "idType": "id_type",
            "id_type": "id_type",
            "idNumber": "id_number",
            "id_number": "id_number",
            "profileImage": "profile_image",
            "profile_image": "profile_image",
            "image": "profile_image",
            "status": "status",
        }
        fields_to_update = ["updated_at"]
        for key, value in update_data.items():
            model_field = field_map.get(key)
            if model_field and value is not None:
                setattr(owner, model_field, value)
                fields_to_update.append(model_field)
        owner.save(update_fields=fields_to_update)
        return owner

    @staticmethod
    def mark_verified(owner: Owner) -> Owner:
        owner.is_verified = True
        owner.kyc_status = Owner.KycStatus.VERIFIED
        owner.save(update_fields=["is_verified", "kyc_status", "updated_at"])
        return owner


__all__ = ["OwnerRepository"]
