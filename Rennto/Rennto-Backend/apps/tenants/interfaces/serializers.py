"""Serializers for Tenant aggregate."""
from __future__ import annotations

from datetime import timedelta
from django.utils import timezone
from rest_framework import serializers
from apps.tenants.infrastructure.models import (
    Tenant,
    TenantIssue,
    TenantJoiningRequest,
    TenantScheduledVisit,
    TenantStayRequest,
)
from apps.tenants.validators import validate_emergency_contact


def _format_local_datetime(dt) -> str:
    """Format an aware/naive datetime in the active local timezone (Asia/Kolkata)."""
    if not dt:
        return ""
    local_dt = timezone.localtime(dt) if timezone.is_aware(dt) else dt
    return local_dt.strftime("%d %b %Y, %I:%M %p")


class TenantProfileSerializer(serializers.ModelSerializer):
    mobileNumber = serializers.CharField(source="mobile_number", read_only=True)
    phone = serializers.CharField(source="mobile_number", read_only=True)
    fullName = serializers.CharField(source="full_name")
    name = serializers.CharField(source="full_name", read_only=True)
    emergencyContact = serializers.CharField(source="emergency_contact")
    profileImage = serializers.CharField(source="profile_image", read_only=True)
    permanentAddress = serializers.CharField(source="permanent_address", read_only=True)
    aadhaarNumber = serializers.CharField(source="aadhaar_number", read_only=True)
    currentPropertyName = serializers.CharField(source="current_property_name", read_only=True)
    currentRoom = serializers.CharField(source="current_room", read_only=True)
    currentBed = serializers.CharField(source="current_bed", read_only=True)
    isVerified = serializers.BooleanField(source="is_verified", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = Tenant
        fields = [
            "id",
            "mobileNumber",
            "phone",
            "fullName",
            "name",
            "emergencyContact",
            "profileImage",
            "gender",
            "permanentAddress",
            "occupation",
            "aadhaarNumber",
            "currentPropertyName",
            "currentRoom",
            "currentBed",
            "status",
            "isVerified",
            "createdAt",
            "updatedAt",
        ]


class UpdateTenantProfileSerializer(serializers.Serializer):
    fullName = serializers.CharField(required=False, allow_blank=True)
    name = serializers.CharField(required=False, allow_blank=True)
    emergencyContact = serializers.CharField(required=False, allow_blank=True)
    profileImage = serializers.CharField(required=False, allow_blank=True)
    image = serializers.CharField(required=False, allow_blank=True)
    gender = serializers.CharField(required=False, allow_blank=True)
    permanentAddress = serializers.CharField(required=False, allow_blank=True)
    address = serializers.CharField(required=False, allow_blank=True)
    occupation = serializers.CharField(required=False, allow_blank=True)
    aadhaarNumber = serializers.CharField(required=False, allow_blank=True)
    aadharNumber = serializers.CharField(required=False, allow_blank=True)
    currentPropertyName = serializers.CharField(required=False, allow_blank=True)
    currentRoom = serializers.CharField(required=False, allow_blank=True)
    currentBed = serializers.CharField(required=False, allow_blank=True)

    def validate_emergencyContact(self, value: str) -> str:
        return validate_emergency_contact(value)


class CreateTenantJoiningRequestSerializer(serializers.Serializer):
    """Payload for submitting a joining request from Book Hostel form or Existing Resident modal."""

    propertyId = serializers.CharField(required=False, allow_blank=True)
    property_id = serializers.CharField(required=False, allow_blank=True)
    category = serializers.CharField(required=False, default="New Tenant Joining")
    floor = serializers.CharField(required=False, allow_blank=True, default="")
    roomNumber = serializers.CharField(required=False, allow_blank=True, default="")
    room_number = serializers.CharField(required=False, allow_blank=True, default="")
    bedNumber = serializers.CharField(required=False, allow_blank=True, default="")
    bed_number = serializers.CharField(required=False, allow_blank=True, default="")
    checkInDate = serializers.CharField(required=False, allow_blank=True)
    check_in_date = serializers.CharField(required=False, allow_blank=True)
    roomAcType = serializers.CharField(required=False, default="Non-AC")
    room_ac_type = serializers.CharField(required=False, default="Non-AC")
    isAc = serializers.BooleanField(required=False, default=False)
    is_ac = serializers.BooleanField(required=False, default=False)
    sharing = serializers.CharField(required=False, allow_blank=True, default="")
    sharingType = serializers.CharField(required=False, allow_blank=True, default="")
    monthlyRent = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        allow_null=True,
    )
    monthly_rent = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        allow_null=True,
    )
    requestedRent = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        allow_null=True,
    )
    requested_rent = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        allow_null=True,
    )
    aadhaarNumber = serializers.CharField(required=False, allow_blank=True, default="")
    aadhaar_number = serializers.CharField(required=False, allow_blank=True, default="")
    checkInTime = serializers.CharField(required=False, allow_blank=True, default="")
    check_in_time = serializers.CharField(required=False, allow_blank=True, default="")
    aadhaarFile = serializers.CharField(required=False, allow_blank=True, default="")
    aadhaarFrontImage = serializers.CharField(required=False, allow_blank=True, default="")
    aadhaar_front_image = serializers.CharField(required=False, allow_blank=True, default="")
    aadhaarBackImage = serializers.CharField(required=False, allow_blank=True, default="")
    aadhaar_back_image = serializers.CharField(required=False, allow_blank=True, default="")
    paymentProof = serializers.CharField(required=False, allow_blank=True, default="")
    paymentProofImage = serializers.CharField(required=False, allow_blank=True, default="")
    payment_proof_image = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs):
        prop_id = attrs.get("propertyId") or attrs.get("property_id")
        if not prop_id:
            raise serializers.ValidationError({"propertyId": "Property ID is required."})

        category_raw = str(attrs.get("category", "New Tenant Joining")).strip().lower()
        is_existing = category_raw in ("existing tenant", "existing resident")

        check_in = attrs.get("checkInDate") or attrs.get("check_in_date")
        if not check_in:
            if is_existing:
                from datetime import date
                check_in = date.today().strftime("%Y-%m-%d")
            else:
                raise serializers.ValidationError({"checkInDate": "Check-in date is required."})

        raw_input = self.initial_data if isinstance(getattr(self, "initial_data", None), dict) else attrs
        attrs["explicit_ac_supplied"] = any(
            k in raw_input and raw_input.get(k) not in (None, "")
            for k in ("roomAcType", "room_ac_type", "isAc", "is_ac")
        )
        attrs["explicit_sharing_supplied"] = any(
            k in raw_input and str(raw_input.get(k) or "").strip() not in ("", "None")
            for k in ("sharing", "sharingType")
        )
        ac_flag = (
            attrs.get("isAc")
            or attrs.get("is_ac")
            or str(attrs.get("roomAcType") or attrs.get("room_ac_type") or "").strip().upper() == "AC"
        )
        attrs["normalized_category"] = "Existing Tenant" if is_existing else "New Tenant Joining"
        attrs["normalized_ac_type"] = "AC" if ac_flag else "Non-AC"
        attrs["normalized_property_id"] = str(prop_id).strip()
        attrs["normalized_check_in"] = str(check_in).strip()
        attrs["normalized_check_in_time"] = str(
            attrs.get("checkInTime") or attrs.get("check_in_time") or ""
        ).strip()
        from apps.bookings.application.joining_requests import _normalize_sharing_label

        raw_sharing_input = (
            raw_input.get("sharing")
            or raw_input.get("sharingType")
            or attrs.get("sharing")
            or attrs.get("sharingType")
            or ""
        )
        attrs["normalized_sharing"] = _normalize_sharing_label(raw_sharing_input) or "1 Sharing"
        attrs["normalized_rent"] = (
            attrs.get("requestedRent")
            or attrs.get("requested_rent")
            or attrs.get("monthlyRent")
            or attrs.get("monthly_rent")
        )
        attrs["normalized_floor"] = attrs.get("floor", "")
        attrs["normalized_room_number"] = attrs.get("roomNumber") or attrs.get("room_number", "")
        attrs["normalized_bed_number"] = attrs.get("bedNumber") or attrs.get("bed_number", "")
        attrs["normalized_aadhaar_number"] = attrs.get("aadhaarNumber") or attrs.get("aadhaar_number", "")
        attrs["normalized_aadhaar_front"] = attrs.get("aadhaarFrontImage") or attrs.get("aadhaarFile") or attrs.get("aadhaar_front_image", "")
        attrs["normalized_aadhaar_back"] = attrs.get("aadhaarBackImage") or attrs.get("aadhaar_back_image", "")
        attrs["normalized_payment_proof"] = (
            attrs.get("paymentProofImage")
            or attrs.get("paymentProof")
            or attrs.get("payment_proof_image", "")
        )
        return attrs


class TenantJoiningRequestSerializer(serializers.ModelSerializer):
    """Full detail serialization of a Tenant Joining Request matching Service Desk format."""

    tenantId = serializers.CharField(source="tenant.id", read_only=True)
    tenantName = serializers.SerializerMethodField()
    phone = serializers.CharField(source="tenant.mobile_number", read_only=True)
    propertyId = serializers.CharField(source="property.id", read_only=True)
    propertyName = serializers.CharField(source="property.name", read_only=True)
    propertyCode = serializers.CharField(source="property.property_code", read_only=True)
    ownerId = serializers.CharField(source="owner.id", read_only=True)
    ownerMobile = serializers.CharField(source="owner.mobile_number", read_only=True)
    ownerName = serializers.SerializerMethodField()
    checkInDate = serializers.SerializerMethodField()
    checkInTime = serializers.SerializerMethodField()
    roomAcType = serializers.SerializerMethodField()
    sharing = serializers.SerializerMethodField()
    monthlyRent = serializers.SerializerMethodField()
    category = serializers.SerializerMethodField()
    type = serializers.SerializerMethodField()
    floor = serializers.CharField(read_only=True)
    roomNumber = serializers.CharField(source="room_number", read_only=True)
    bedNumber = serializers.CharField(source="bed_number", read_only=True)
    createdAt = serializers.SerializerMethodField()
    createdAtIso = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.SerializerMethodField()
    adminNote = serializers.CharField(source="admin_note", read_only=True)

    aadhaarNumber = serializers.CharField(source="aadhaar_number", read_only=True)
    aadhaarFrontImage = serializers.CharField(source="aadhaar_front_image", read_only=True)
    aadhaarBackImage = serializers.CharField(source="aadhaar_back_image", read_only=True)
    idProofStatus = serializers.CharField(source="id_proof_status", read_only=True)
    idProofAdminNote = serializers.CharField(source="id_proof_admin_note", read_only=True)
    paymentStatus = serializers.CharField(source="payment_status", read_only=True)
    paymentType = serializers.CharField(source="payment_type", read_only=True)
    paidAmount = serializers.SerializerMethodField()
    remainingAmount = serializers.SerializerMethodField()
    paymentTransactionId = serializers.CharField(source="payment_transaction_id", read_only=True)
    paymentProofImage = serializers.CharField(source="payment_proof_image", read_only=True)
    paidAt = serializers.SerializerMethodField()
    vacatedDate = serializers.CharField(source="vacated_date", read_only=True)
    vacatedTime = serializers.CharField(source="vacated_time", read_only=True)
    vacatedAt = serializers.SerializerMethodField()
    idProofSubmittedAt = serializers.SerializerMethodField()
    idProofReviewedAt = serializers.SerializerMethodField()

    # Enhanced Hostel & Stay Details for "My Stay"
    propertyImage = serializers.SerializerMethodField()
    coverImage = serializers.SerializerMethodField()
    image = serializers.SerializerMethodField()
    galleryImages = serializers.SerializerMethodField()
    address = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    city = serializers.SerializerMethodField()
    state = serializers.SerializerMethodField()
    postalCode = serializers.SerializerMethodField()
    securityDeposit = serializers.SerializerMethodField()
    acExtraCharge = serializers.SerializerMethodField()
    facilities = serializers.SerializerMethodField()
    stayType = serializers.SerializerMethodField()
    stayCategory = serializers.SerializerMethodField()
    wardenName = serializers.SerializerMethodField()
    wardenPhone = serializers.SerializerMethodField()
    currentRoom = serializers.SerializerMethodField()
    currentBed = serializers.SerializerMethodField()
    currentFloor = serializers.SerializerMethodField()

    class Meta:
        model = TenantJoiningRequest
        fields = [
            "id",
            "tenantId",
            "tenantName",
            "phone",
            "propertyId",
            "propertyName",
            "propertyCode",
            "propertyImage",
            "coverImage",
            "image",
            "galleryImages",
            "address",
            "location",
            "city",
            "state",
            "postalCode",
            "securityDeposit",
            "acExtraCharge",
            "facilities",
            "stayType",
            "stayCategory",
            "ownerId",
            "ownerMobile",
            "ownerName",
            "wardenName",
            "wardenPhone",
            "checkInDate",
            "checkInTime",
            "roomAcType",
            "sharing",
            "floor",
            "roomNumber",
            "bedNumber",
            "currentRoom",
            "currentBed",
            "currentFloor",
            "monthlyRent",
            "status",
            "category",
            "type",
            "adminNote",
            "aadhaarNumber",
            "aadhaarFrontImage",
            "aadhaarBackImage",
            "idProofStatus",
            "idProofSubmittedAt",
            "idProofReviewedAt",
            "idProofAdminNote",
            "paymentStatus",
            "paymentType",
            "paidAmount",
            "remainingAmount",
            "paymentTransactionId",
            "paymentProofImage",
            "paidAt",
            "vacatedDate",
            "vacatedTime",
            "vacatedAt",
            "createdAt",
            "createdAtIso",
            "updatedAt",
        ]

    def get_paidAmount(self, obj: TenantJoiningRequest) -> str:
        return f"{float(obj.paid_amount or 0):.2f}"

    def get_remainingAmount(self, obj: TenantJoiningRequest) -> str:
        rent = float(obj.monthly_rent or 0)
        paid = float(obj.paid_amount or 0)
        if obj.payment_status == TenantJoiningRequest.PaymentStatus.FULLY_PAID:
            return "0.00"
        rem = max(0.0, rent - paid)
        return f"{rem:.2f}"

    def get_paidAt(self, obj: TenantJoiningRequest) -> str:
        return _format_local_datetime(obj.paid_at)

    def get_vacatedAt(self, obj: TenantJoiningRequest) -> str:
        return _format_local_datetime(obj.vacated_at)

    def get_idProofSubmittedAt(self, obj: TenantJoiningRequest) -> str:
        return _format_local_datetime(obj.id_proof_submitted_at)

    def get_idProofReviewedAt(self, obj: TenantJoiningRequest) -> str:
        return _format_local_datetime(obj.id_proof_reviewed_at)

    def get_tenantName(self, obj: TenantJoiningRequest) -> str:
        if obj.tenant and obj.tenant.full_name:
            return obj.tenant.full_name
        return "Tenant"

    def get_ownerName(self, obj: TenantJoiningRequest) -> str:
        if obj.owner and obj.owner.full_name:
            return obj.owner.full_name
        return "Property Owner"

    def get_wardenName(self, obj: TenantJoiningRequest) -> str:
        if obj.owner and obj.owner.full_name:
            return obj.owner.full_name
        return "Property Caretaker"

    def get_wardenPhone(self, obj: TenantJoiningRequest) -> str:
        if obj.owner and obj.owner.mobile_number:
            return obj.owner.mobile_number
        return ""

    def _get_resolved_room_meta(self, obj: TenantJoiningRequest) -> dict:
        cache = getattr(self, "_resolved_room_meta_cache", None)
        if cache is None:
            cache = {}
            self._resolved_room_meta_cache = cache
        key = str(getattr(obj, "id", id(obj)))
        if key in cache:
            return cache[key]
        is_existing = str(obj.category or "").strip().lower() in ("existing tenant", "existing resident")
        if obj.property and obj.room_number and (obj.status == TenantJoiningRequest.Status.APPROVED or is_existing):
            from apps.bookings.application.joining_requests import _resolve_allotted_room_meta
            meta = _resolve_allotted_room_meta(obj.property, obj.floor or "", obj.room_number or "")
        else:
            meta = {}
        cache[key] = meta
        return meta

    def get_roomAcType(self, obj: TenantJoiningRequest) -> str:
        meta = self._get_resolved_room_meta(obj)
        return str(meta.get("ac_type") or obj.room_ac_type or "Non-AC")

    def get_sharing(self, obj: TenantJoiningRequest) -> str:
        meta = self._get_resolved_room_meta(obj)
        if meta.get("sharing"):
            return str(meta["sharing"])
        from apps.bookings.application.joining_requests import _normalize_sharing_label
        return _normalize_sharing_label(obj.sharing)

    def get_checkInDate(self, obj: TenantJoiningRequest) -> str:
        if obj.check_in_date:
            return obj.check_in_date.strftime("%Y-%m-%d")
        return ""

    def get_checkInTime(self, obj: TenantJoiningRequest) -> str:
        explicit = str(getattr(obj, "check_in_time", "") or "").strip()
        if explicit:
            return explicit
        if obj.created_at:
            local_dt = timezone.localtime(obj.created_at) if timezone.is_aware(obj.created_at) else obj.created_at
            return local_dt.strftime("%I:%M %p")
        return ""

    def get_monthlyRent(self, obj: TenantJoiningRequest) -> str:
        return f"{float(obj.monthly_rent or 0):.2f}"

    def get_category(self, obj: TenantJoiningRequest) -> str:
        if obj.category == TenantJoiningRequest.Category.EXISTING_TENANT or obj.category == "Existing Tenant":
            return "Existing Tenant"
        return "New Tenant Joining"

    def get_type(self, obj: TenantJoiningRequest) -> str:
        if obj.category == TenantJoiningRequest.Category.EXISTING_TENANT or obj.category == "Existing Tenant":
            return "Existing Tenant"
        return "New Tenant Joining"

    def get_propertyImage(self, obj: TenantJoiningRequest) -> str:
        if obj.property:
            return obj.property.cover_image or (obj.property.gallery_images[0] if obj.property.gallery_images else "")
        return ""

    def get_coverImage(self, obj: TenantJoiningRequest) -> str:
        return obj.property.cover_image if obj.property else ""

    def get_image(self, obj: TenantJoiningRequest) -> str:
        if obj.property:
            return obj.property.cover_image or (obj.property.gallery_images[0] if obj.property.gallery_images else "")
        return ""

    def get_galleryImages(self, obj: TenantJoiningRequest) -> list:
        return obj.property.gallery_images if (obj.property and obj.property.gallery_images) else []

    def get_address(self, obj: TenantJoiningRequest) -> str:
        if obj.property:
            loc = obj.property.location_name or ""
            city = obj.property.city or ""
            return loc if loc else city
        return ""

    def get_location(self, obj: TenantJoiningRequest) -> str:
        if obj.property:
            return obj.property.location_name or obj.property.city or ""
        return ""

    def get_city(self, obj: TenantJoiningRequest) -> str:
        return obj.property.city if obj.property else ""

    def get_state(self, obj: TenantJoiningRequest) -> str:
        return obj.property.state if obj.property else ""

    def get_postalCode(self, obj: TenantJoiningRequest) -> str:
        return obj.property.postal_code if obj.property else ""

    def get_securityDeposit(self, obj: TenantJoiningRequest) -> float:
        return float(obj.property.security_deposit or 0) if obj.property else 0.0

    def get_acExtraCharge(self, obj: TenantJoiningRequest) -> float:
        return float(obj.property.ac_extra_charge or 0) if obj.property else 0.0

    def get_facilities(self, obj: TenantJoiningRequest) -> list:
        return obj.property.facilities if (obj.property and obj.property.facilities) else []

    def get_stayType(self, obj: TenantJoiningRequest) -> str:
        if obj.property:
            return getattr(obj.property, "stay_type", "") or getattr(obj.property, "stay_category", "") or "Hostel"
        return "Hostel"

    def get_stayCategory(self, obj: TenantJoiningRequest) -> str:
        if obj.property:
            return getattr(obj.property, "stay_category", "") or getattr(obj.property, "stay_type", "") or "Hostel"
        return "Hostel"

    def get_currentRoom(self, obj: TenantJoiningRequest) -> str:
        return obj.room_number or ""

    def get_currentBed(self, obj: TenantJoiningRequest) -> str:
        return obj.bed_number or ""

    def get_currentFloor(self, obj: TenantJoiningRequest) -> str:
        return obj.floor or ""

    def get_createdAt(self, obj: TenantJoiningRequest) -> str:
        return _format_local_datetime(obj.created_at)

    def get_updatedAt(self, obj: TenantJoiningRequest) -> str:
        return _format_local_datetime(obj.updated_at)


class UpdateJoiningRequestStatusSerializer(serializers.Serializer):
    """Validation for Owner updating joining request status (Approved / Rejected) and allocating room/bed."""

    status = serializers.ChoiceField(
        choices=["Approved", "Rejected", "Pending", "APPROVED", "REJECTED", "PENDING"]
    )
    adminNote = serializers.CharField(required=False, allow_blank=True, default="")
    admin_note = serializers.CharField(required=False, allow_blank=True, default="")
    floor = serializers.CharField(required=False, allow_blank=True, default="")
    roomNumber = serializers.CharField(required=False, allow_blank=True, default="")
    room_number = serializers.CharField(required=False, allow_blank=True, default="")
    bedNumber = serializers.CharField(required=False, allow_blank=True, default="")
    bed_number = serializers.CharField(required=False, allow_blank=True, default="")
    roomAcType = serializers.CharField(required=False, allow_blank=True, default="")
    room_ac_type = serializers.CharField(required=False, allow_blank=True, default="")
    sharing = serializers.CharField(required=False, allow_blank=True, default="")
    monthlyRent = serializers.DecimalField(
        max_digits=12, decimal_places=2, required=False, allow_null=True
    )
    monthly_rent = serializers.DecimalField(
        max_digits=12, decimal_places=2, required=False, allow_null=True
    )

    def validate_status(self, value: str) -> str:
        v = str(value).strip().capitalize()
        if v not in ("Approved", "Rejected", "Pending"):
            raise serializers.ValidationError("Status must be Approved, Rejected, or Pending.")
        return v


class SubmitTenantIDProofSerializer(serializers.Serializer):
    """Validation for tenant submitting Aadhaar front and back documents."""

    aadhaarNumber = serializers.CharField(required=False, allow_blank=True)
    aadhaar_number = serializers.CharField(required=False, allow_blank=True)
    aadhaarFrontImage = serializers.CharField(required=False, allow_blank=True)
    aadhaar_front_image = serializers.CharField(required=False, allow_blank=True)
    aadhaarBackImage = serializers.CharField(required=False, allow_blank=True)
    aadhaar_back_image = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        import re
        raw_num = attrs.get("aadhaarNumber") or attrs.get("aadhaar_number") or ""
        digits = re.sub(r"\D", "", str(raw_num))
        if len(digits) != 12:
            raise serializers.ValidationError({"aadhaarNumber": "Aadhaar number must be exactly 12 digits."})

        front_img = attrs.get("aadhaarFrontImage") or attrs.get("aadhaar_front_image") or ""
        if not str(front_img).strip():
            raise serializers.ValidationError({"aadhaarFrontImage": "Aadhaar Front image is required."})

        back_img = attrs.get("aadhaarBackImage") or attrs.get("aadhaar_back_image") or ""

        attrs["normalized_aadhaar_number"] = digits
        attrs["normalized_front_image"] = str(front_img).strip()
        attrs["normalized_back_image"] = str(back_img).strip()
        return attrs


class ReviewTenantIDProofSerializer(serializers.Serializer):
    """Validation for Owner reviewing and approving/rejecting tenant ID proof."""

    status = serializers.ChoiceField(
        choices=["Approved", "Rejected", "APPROVED", "REJECTED"]
    )
    adminNote = serializers.CharField(required=False, allow_blank=True, default="")
    admin_note = serializers.CharField(required=False, allow_blank=True, default="")

    def validate_status(self, value: str) -> str:
        v = str(value).strip().capitalize()
        if v not in ("Approved", "Rejected"):
            raise serializers.ValidationError("Status must be 'Approved' or 'Rejected'.")
        return v


class ProcessMoveInPaymentSerializer(serializers.Serializer):
    """Validation for tenant completing advance or full payment for approved joining request."""

    paymentType = serializers.ChoiceField(
        choices=["Advance", "Full", "advance", "full", "ADVANCE", "FULL"],
        default="Advance",
    )
    payment_type = serializers.CharField(required=False, allow_blank=True)
    paidAmount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=1,
        required=False,
    )
    paid_amount = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        min_value=1,
        required=False,
    )
    transactionId = serializers.CharField(required=False, allow_blank=True, default="")
    transaction_id = serializers.CharField(required=False, allow_blank=True, default="")
    paymentProofImage = serializers.CharField(required=False, allow_blank=True, default="")
    payment_proof_image = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs):
        p_type = (attrs.get("paymentType") or attrs.get("payment_type") or "Advance").capitalize()
        if p_type not in ("Advance", "Full"):
            p_type = "Advance"
        attrs["normalized_payment_type"] = p_type

        amount = attrs.get("paidAmount") or attrs.get("paid_amount")
        if not amount:
            raise serializers.ValidationError({"paidAmount": "Payment amount is required and must be greater than 0."})
        attrs["normalized_paid_amount"] = amount

        tx_id = (attrs.get("transactionId") or attrs.get("transaction_id") or "").strip()
        attrs["normalized_transaction_id"] = tx_id

        proof = (attrs.get("paymentProofImage") or attrs.get("payment_proof_image") or "").strip()
        attrs["normalized_payment_proof"] = proof

        return attrs


class TenantScheduledVisitSerializer(serializers.ModelSerializer):
    """Output serializer for scheduled property visits."""

    id = serializers.CharField(read_only=True)
    propertyId = serializers.CharField(source="property_id", read_only=True)
    propertyName = serializers.SerializerMethodField()
    propertyImage = serializers.SerializerMethodField()
    propertyAddress = serializers.SerializerMethodField()
    ownerId = serializers.CharField(source="owner_id", read_only=True)
    ownerName = serializers.SerializerMethodField()
    ownerMobile = serializers.SerializerMethodField()
    tenantId = serializers.CharField(source="tenant_id", read_only=True, allow_null=True)
    visitorName = serializers.CharField(source="visitor_name")
    visitorPhone = serializers.CharField(source="visitor_phone")
    visitDate = serializers.DateField(source="visit_date")
    timeSlot = serializers.CharField(source="time_slot")
    sharingPreference = serializers.CharField(source="sharing_preference")
    acPreference = serializers.CharField(source="ac_preference")
    status = serializers.CharField()
    notes = serializers.CharField(allow_blank=True)
    adminNote = serializers.CharField(source="admin_note", allow_blank=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = TenantScheduledVisit
        fields = [
            "id",
            "propertyId",
            "propertyName",
            "propertyImage",
            "propertyAddress",
            "ownerId",
            "ownerName",
            "ownerMobile",
            "tenantId",
            "visitorName",
            "visitorPhone",
            "visitDate",
            "timeSlot",
            "sharingPreference",
            "acPreference",
            "status",
            "notes",
            "adminNote",
            "createdAt",
            "updatedAt",
        ]

    def get_propertyName(self, obj: TenantScheduledVisit) -> str:
        if not obj.property:
            return ""
        return getattr(obj.property, "name", "") or getattr(obj.property, "title", "")

    def get_propertyImage(self, obj: TenantScheduledVisit) -> str:
        if not obj.property:
            return ""
        return getattr(obj.property, "cover_image", "") or getattr(obj.property, "image", "")

    def get_propertyAddress(self, obj: TenantScheduledVisit) -> str:
        if not obj.property:
            return ""
        return getattr(obj.property, "location_name", "") or getattr(obj.property, "address", "")

    def get_ownerName(self, obj: TenantScheduledVisit) -> str:
        if not obj.owner:
            return ""
        return getattr(obj.owner, "full_name", "") or getattr(obj.owner, "name", "")

    def get_ownerMobile(self, obj: TenantScheduledVisit) -> str:
        if not obj.owner:
            return ""
        return getattr(obj.owner, "mobile_number", "") or getattr(obj.owner, "phone", "")


class CreateScheduledVisitSerializer(serializers.Serializer):
    """Input serializer for scheduling a property visit."""

    propertyId = serializers.CharField(required=False, allow_blank=True)
    property_id = serializers.CharField(required=False, allow_blank=True)
    propertyName = serializers.CharField(required=False, allow_blank=True)
    property_name = serializers.CharField(required=False, allow_blank=True)
    title = serializers.CharField(required=False, allow_blank=True)
    visitorName = serializers.CharField(required=False, allow_blank=True)
    name = serializers.CharField(required=False, allow_blank=True)
    visitorPhone = serializers.CharField(required=False, allow_blank=True)
    phone = serializers.CharField(required=False, allow_blank=True)
    visitDate = serializers.CharField(required=False)
    visit_date = serializers.CharField(required=False)
    selectedDay = serializers.CharField(required=False)
    selectedDate = serializers.CharField(required=False)
    timeSlot = serializers.CharField(required=False)
    time_slot = serializers.CharField(required=False)
    selectedSlot = serializers.CharField(required=False)
    sharingPreference = serializers.CharField(required=False, allow_blank=True)
    sharing = serializers.CharField(required=False, allow_blank=True)
    selectedSharing = serializers.CharField(required=False, allow_blank=True)
    acPreference = serializers.CharField(required=False, allow_blank=True)
    isAcSelected = serializers.BooleanField(required=False)
    notes = serializers.CharField(required=False, allow_blank=True)


class UpdateScheduledVisitStatusSerializer(serializers.Serializer):
    """Input serializer for owner updating scheduled visit status."""

    status = serializers.CharField(required=True)
    adminNote = serializers.CharField(required=False, allow_blank=True)
    admin_note = serializers.CharField(required=False, allow_blank=True)


class TenantIssueSerializer(serializers.ModelSerializer):
    """Serializer for TenantIssue returned to both Tenant and Owner."""

    id = serializers.UUIDField(read_only=True)
    propertyId = serializers.UUIDField(source="property_id", read_only=True)
    propertyName = serializers.CharField(source="property.name", read_only=True)
    ownerId = serializers.CharField(source="owner_id", read_only=True)
    ownerName = serializers.CharField(source="owner.full_name", read_only=True)
    tenantId = serializers.CharField(source="tenant_id", read_only=True)
    tenantName = serializers.SerializerMethodField()
    tenantPhone = serializers.CharField(source="tenant.mobile_number", read_only=True)
    roomNo = serializers.CharField(source="room_number", read_only=True)
    floorNo = serializers.CharField(source="floor", read_only=True)
    bedNo = serializers.CharField(source="bed_number", read_only=True)
    imageUri = serializers.CharField(source="image_url", read_only=True)
    ownerNote = serializers.CharField(source="owner_note", read_only=True)
    isRead = serializers.BooleanField(source="is_read", read_only=True)
    createdAt = serializers.SerializerMethodField()
    createdAtIso = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.SerializerMethodField()
    resolvedAt = serializers.SerializerMethodField()
    resolvedAtIso = serializers.DateTimeField(source="resolved_at", read_only=True)
    canReopen = serializers.SerializerMethodField()

    class Meta:
        model = TenantIssue
        fields = [
            "id",
            "propertyId",
            "propertyName",
            "ownerId",
            "ownerName",
            "tenantId",
            "tenantName",
            "tenantPhone",
            "title",
            "description",
            "category",
            "severity",
            "status",
            "roomNo",
            "floorNo",
            "bedNo",
            "imageUri",
            "ownerNote",
            "isRead",
            "createdAt",
            "createdAtIso",
            "updatedAt",
            "resolvedAt",
            "resolvedAtIso",
            "canReopen",
        ]

    def get_tenantName(self, obj: TenantIssue) -> str:
        if obj.tenant:
            return obj.tenant.full_name or obj.tenant.mobile_number or "Tenant"
        return "Tenant"

    def get_createdAt(self, obj: TenantIssue) -> str:
        return _format_local_datetime(obj.created_at)

    def get_updatedAt(self, obj: TenantIssue) -> str:
        return _format_local_datetime(obj.updated_at)

    def get_resolvedAt(self, obj: TenantIssue) -> str:
        return _format_local_datetime(obj.resolved_at)

    def get_canReopen(self, obj: TenantIssue) -> bool:
        if obj.status != TenantIssue.Status.COMPLETED:
            return False
        if not obj.resolved_at:
            return True
        return (timezone.now() - obj.resolved_at) <= timedelta(hours=1)


class CreateTenantIssueSerializer(serializers.Serializer):
    """Input serializer when a joined tenant raises a hostel maintenance issue."""

    propertyId = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    property_id = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    title = serializers.CharField(required=True, max_length=160)
    description = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    category = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="Maintenance")
    severity = serializers.ChoiceField(
        choices=["High", "Medium", "Low"],
        required=False,
        default="Medium",
    )
    roomNo = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    roomNumber = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    floorNo = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    floor = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    bedNo = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    bedNumber = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    imageUri = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    imageUrl = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")


class UpdateTenantIssueStatusSerializer(serializers.Serializer):
    """Input serializer when owner updates an issue status or note."""

    status = serializers.ChoiceField(
        choices=["Pending", "In Progress", "Completed"],
        required=False,
    )
    ownerNote = serializers.CharField(required=False, allow_blank=True)
    owner_note = serializers.CharField(required=False, allow_blank=True)
    isRead = serializers.BooleanField(required=False)
    is_read = serializers.BooleanField(required=False)


class TenantStayRequestSerializer(serializers.ModelSerializer):
    """Serializer for TenantStayRequest returned to Tenant and Owner."""

    id = serializers.UUIDField(read_only=True)
    propertyId = serializers.UUIDField(source="property_id", read_only=True)
    propertyName = serializers.CharField(source="property.name", read_only=True)
    ownerId = serializers.CharField(source="owner_id", read_only=True)
    ownerName = serializers.CharField(source="owner.full_name", read_only=True)
    tenantId = serializers.CharField(source="tenant_id", read_only=True)
    tenantName = serializers.SerializerMethodField()
    tenantPhone = serializers.CharField(source="tenant.mobile_number", read_only=True)
    type = serializers.CharField(source="request_type", read_only=True)
    requestType = serializers.CharField(source="request_type", read_only=True)
    effectiveDate = serializers.CharField(source="effective_date", read_only=True)
    roomNo = serializers.CharField(source="room_number", read_only=True)
    floorNo = serializers.CharField(source="floor", read_only=True)
    bedNo = serializers.CharField(source="bed_number", read_only=True)
    adminNote = serializers.CharField(source="admin_note", read_only=True)
    dateSubmitted = serializers.SerializerMethodField()
    createdAt = serializers.SerializerMethodField()
    updatedAt = serializers.SerializerMethodField()

    class Meta:
        model = TenantStayRequest
        fields = [
            "id",
            "propertyId",
            "propertyName",
            "ownerId",
            "ownerName",
            "tenantId",
            "tenantName",
            "tenantPhone",
            "type",
            "requestType",
            "target",
            "reason",
            "effectiveDate",
            "roomNo",
            "floorNo",
            "bedNo",
            "status",
            "adminNote",
            "dateSubmitted",
            "createdAt",
            "updatedAt",
        ]

    def get_tenantName(self, obj: TenantStayRequest) -> str:
        if obj.tenant:
            return obj.tenant.full_name or obj.tenant.mobile_number or "Tenant"
        return "Tenant"

    def get_dateSubmitted(self, obj: TenantStayRequest) -> str:
        if obj.created_at:
            return obj.created_at.strftime("%d %b %Y, %I:%M %p")
        return ""

    def get_createdAt(self, obj: TenantStayRequest) -> str:
        if obj.created_at:
            return obj.created_at.strftime("%d %b %Y, %I:%M %p")
        return ""

    def get_updatedAt(self, obj: TenantStayRequest) -> str:
        if obj.updated_at:
            return obj.updated_at.strftime("%d %b %Y, %I:%M %p")
        return ""


class CreateTenantStayRequestSerializer(serializers.Serializer):
    """Input serializer when a joined tenant submits a Room Change / Hostel Transfer / Vacate Notice."""

    propertyId = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    property_id = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    type = serializers.ChoiceField(
        choices=["Room Change", "Hostel Transfer", "Vacate Notice"],
        required=False,
    )
    requestType = serializers.ChoiceField(
        choices=["Room Change", "Hostel Transfer", "Vacate Notice"],
        required=False,
    )
    target = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    reason = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    effectiveDate = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    effective_date = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    roomNo = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    floorNo = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    bedNo = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")


class UpdateTenantStayRequestStatusSerializer(serializers.Serializer):
    """Input serializer when owner approves/rejects a tenant stay request."""

    status = serializers.ChoiceField(choices=["Pending", "Approved", "Rejected"])
    adminNote = serializers.CharField(required=False, allow_blank=True, default="")
    admin_note = serializers.CharField(required=False, allow_blank=True, default="")


__all__ = [
    "TenantProfileSerializer",
    "UpdateTenantProfileSerializer",
    "CreateTenantJoiningRequestSerializer",
    "TenantJoiningRequestSerializer",
    "UpdateJoiningRequestStatusSerializer",
    "SubmitTenantIDProofSerializer",
    "ReviewTenantIDProofSerializer",
    "ProcessMoveInPaymentSerializer",
    "TenantScheduledVisitSerializer",
    "CreateScheduledVisitSerializer",
    "UpdateScheduledVisitStatusSerializer",
    "TenantIssueSerializer",
    "CreateTenantIssueSerializer",
    "UpdateTenantIssueStatusSerializer",
    "TenantStayRequestSerializer",
    "CreateTenantStayRequestSerializer",
    "UpdateTenantStayRequestStatusSerializer",
]

