"""Application use cases for Tenant ID Proof and Aadhaar verification."""
from __future__ import annotations

import re
from typing import Any
from django.db import transaction
from django.utils import timezone

from apps.owners.models import Owner
from apps.tenants.models import Tenant, TenantJoiningRequest
from apps.tenants.repositories import (
    TenantJoiningRequestRepository,
    TenantRepository,
)
from shared.exceptions import (
    AuthorizationError,
    ResourceNotFoundError,
    ValidationError,
)


def submit_tenant_id_proof_use_case(
    user: Any,
    request_id: str,
    aadhaar_number: str,
    aadhaar_front_image: str,
    aadhaar_back_image: str = "",
) -> TenantJoiningRequest:
    """
    Tenant uploads and submits Aadhaar front and back documents.
    Enabled AFTER the owner accepts/approves the joining request.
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
        raise AuthorizationError(message="You are not authorized to submit ID proof for this request.")

    if req.status != TenantJoiningRequest.Status.APPROVED:
        raise ValidationError(
            message="ID proof upload is enabled only after the owner accepts your joining request."
        )

    digits = re.sub(r"\D", "", str(aadhaar_number or ""))
    if len(digits) != 12:
        raise ValidationError(message="Aadhaar number must be exactly 12 digits.")

    if not aadhaar_front_image or not str(aadhaar_front_image).strip():
        raise ValidationError(message="Aadhaar Front image is required.")

    with transaction.atomic():
        req.aadhaar_number = digits
        req.aadhaar_front_image = aadhaar_front_image
        req.aadhaar_back_image = aadhaar_back_image
        req.id_proof_status = TenantJoiningRequest.IDProofStatus.SUBMITTED
        req.id_proof_submitted_at = timezone.now()
        req.id_proof_admin_note = ""
        req.save(
            update_fields=[
                "aadhaar_number",
                "aadhaar_front_image",
                "aadhaar_back_image",
                "id_proof_status",
                "id_proof_submitted_at",
                "id_proof_admin_note",
                "updated_at",
            ]
        )

    return req


def review_tenant_id_proof_use_case(
    user: Any,
    request_id: str,
    status: str,
    admin_note: str = "",
) -> TenantJoiningRequest:
    """
    Owner reviews and approves or rejects the tenant's submitted ID proof.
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
        raise AuthorizationError(message="You are not authorized to review requests for this property.")

    formatted_status = str(status).strip().capitalize()
    if formatted_status not in ("Approved", "Rejected"):
        raise ValidationError(message="ID Proof review status must be 'Approved' or 'Rejected'.")

    with transaction.atomic():
        req.id_proof_status = formatted_status
        req.id_proof_reviewed_at = timezone.now()
        if admin_note:
            req.id_proof_admin_note = admin_note
        update_fields = [
            "id_proof_status",
            "id_proof_reviewed_at",
            "id_proof_admin_note",
            "updated_at",
        ]

        is_existing = str(req.category).strip().lower() in ("existing tenant", "existing resident")
        if formatted_status == "Approved" and is_existing:
            req.payment_status = TenantJoiningRequest.PaymentStatus.FULLY_PAID
            update_fields.append("payment_status")

        req.save(update_fields=update_fields)

        if formatted_status == "Approved" and req.tenant:
            req.tenant.is_verified = True
            tenant_updates = ["is_verified", "updated_at"]
            if is_existing:
                if req.property:
                    req.tenant.current_property_name = getattr(req.property, "name", "") or getattr(req.property, "title", "")
                    tenant_updates.append("current_property_name")
                if req.room_number:
                    req.tenant.current_room = req.room_number
                    tenant_updates.append("current_room")
                if req.bed_number:
                    req.tenant.current_bed = req.bed_number
                    tenant_updates.append("current_bed")
            req.tenant.save(update_fields=tenant_updates)

    return req


__all__ = [
    "submit_tenant_id_proof_use_case",
    "review_tenant_id_proof_use_case",
]
