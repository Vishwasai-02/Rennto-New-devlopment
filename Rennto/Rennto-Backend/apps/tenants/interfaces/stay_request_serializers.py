"""Serializers for Tenant Stay Requests (Room Change & Vacate Notice)."""
from __future__ import annotations

from typing import Any, Dict
from django.utils import timezone
from rest_framework import serializers

from apps.tenants.application.stay_requests import (
    STAY_REQ_CATEGORY_PREFIX,
    decode_stay_request_description,
)
from apps.tenants.models import TenantIssue


class CreateTenantStayRequestSerializer(serializers.Serializer):
    """Input validation for Room Change or Vacate Notice requests."""

    propertyId = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    property_id = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    requestType = serializers.ChoiceField(
        choices=["Room Change", "Vacate Notice"],
        required=False,
        default="Room Change",
    )
    type = serializers.ChoiceField(
        choices=["Room Change", "Vacate Notice"],
        required=False,
    )
    requestedFloor = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    requested_floor = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    requestedRoom = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    requested_room = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    requestedBed = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    requested_bed = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    preferredSharing = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    requestedSharing = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    roomAcType = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    room_ac_type = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    requestedRent = serializers.DecimalField(
        max_digits=12,
        decimal_places=2,
        required=False,
        allow_null=True,
    )
    effectiveDate = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    effective_date = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    effectiveTime = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    effective_time = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    vacatedTime = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    vacated_time = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    reason = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    description = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    currentFloor = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    currentRoom = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    currentBed = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    currentSharing = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")


class UpdateStayRequestStatusSerializer(serializers.Serializer):
    """Owner review status update payload for tenant stay requests."""

    status = serializers.ChoiceField(choices=["Pending", "Approved", "Rejected"])
    adminNote = serializers.CharField(required=False, allow_blank=True, default="")
    ownerNote = serializers.CharField(required=False, allow_blank=True, default="")
    effectiveDate = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    effective_date = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    effectiveTime = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    effective_time = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    vacatedDate = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    vacated_date = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    vacatedTime = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")
    vacated_time = serializers.CharField(required=False, allow_blank=True, allow_null=True, default="")


class TenantStayRequestSerializer(serializers.ModelSerializer):
    """Canonical serialized payload for tenant and owner Service Desk stay requests."""

    id = serializers.CharField(read_only=True)
    propertyId = serializers.CharField(source="property_id", read_only=True)
    propertyName = serializers.CharField(source="property.name", read_only=True, default="")
    ownerId = serializers.CharField(source="owner_id", read_only=True)
    ownerName = serializers.CharField(source="owner.full_name", read_only=True, default="")
    tenantId = serializers.CharField(source="tenant_id", read_only=True)
    tenantName = serializers.SerializerMethodField()
    tenantPhone = serializers.CharField(source="tenant.mobile_number", read_only=True, default="")
    type = serializers.SerializerMethodField()
    requestType = serializers.SerializerMethodField()
    status = serializers.CharField(read_only=True)
    currentFloor = serializers.SerializerMethodField()
    currentRoom = serializers.SerializerMethodField()
    currentBed = serializers.SerializerMethodField()
    currentSharing = serializers.SerializerMethodField()
    requestedFloor = serializers.SerializerMethodField()
    requestedRoom = serializers.SerializerMethodField()
    requestedBed = serializers.SerializerMethodField()
    preferredSharing = serializers.SerializerMethodField()
    requestedSharing = serializers.SerializerMethodField()
    roomAcType = serializers.SerializerMethodField()
    requestedRent = serializers.SerializerMethodField()
    effectiveDate = serializers.SerializerMethodField()
    effectiveTime = serializers.SerializerMethodField()
    vacatedDate = serializers.SerializerMethodField()
    vacatedTime = serializers.SerializerMethodField()
    target = serializers.SerializerMethodField()
    reason = serializers.SerializerMethodField()
    adminNote = serializers.CharField(source="owner_note", read_only=True)
    ownerNote = serializers.CharField(source="owner_note", read_only=True)
    dateSubmitted = serializers.SerializerMethodField()
    createdAt = serializers.SerializerMethodField()
    createdAtIso = serializers.DateTimeField(source="created_at", read_only=True)
    aadhaarNumber = serializers.SerializerMethodField()
    aadhaarFrontImage = serializers.SerializerMethodField()
    aadhaarBackImage = serializers.SerializerMethodField()
    idProofStatus = serializers.SerializerMethodField()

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
            "type",
            "requestType",
            "status",
            "currentFloor",
            "currentRoom",
            "currentBed",
            "currentSharing",
            "requestedFloor",
            "requestedRoom",
            "requestedBed",
            "preferredSharing",
            "requestedSharing",
            "roomAcType",
            "requestedRent",
            "effectiveDate",
            "effectiveTime",
            "vacatedDate",
            "vacatedTime",
            "target",
            "reason",
            "adminNote",
            "ownerNote",
            "dateSubmitted",
            "createdAt",
            "createdAtIso",
            "aadhaarNumber",
            "aadhaarFrontImage",
            "aadhaarBackImage",
            "idProofStatus",
        ]

    def _latest_joining_doc(self, obj: TenantIssue):
        cache_attr = "_cached_joining_doc"
        if not hasattr(obj, cache_attr):
            from apps.tenants.models import TenantJoiningRequest
            doc = None
            if obj.tenant_id:
                doc = (
                    TenantJoiningRequest.objects.filter(tenant_id=obj.tenant_id)
                    .exclude(aadhaar_front_image="", aadhaar_number="")
                    .order_by("-updated_at", "-created_at")
                    .first()
                )
            setattr(obj, cache_attr, doc)
        return getattr(obj, cache_attr)

    def get_aadhaarNumber(self, obj: TenantIssue) -> str:
        doc = self._latest_joining_doc(obj)
        if doc and doc.aadhaar_number:
            return doc.aadhaar_number
        return getattr(obj.tenant, "aadhaar_number", "") or ""

    def get_aadhaarFrontImage(self, obj: TenantIssue) -> str:
        doc = self._latest_joining_doc(obj)
        return (doc.aadhaar_front_image if doc else "") or ""

    def get_aadhaarBackImage(self, obj: TenantIssue) -> str:
        doc = self._latest_joining_doc(obj)
        return (doc.aadhaar_back_image if doc else "") or ""

    def get_idProofStatus(self, obj: TenantIssue) -> str:
        doc = self._latest_joining_doc(obj)
        return (doc.id_proof_status if doc else "") or ""

    def _meta(self, obj: TenantIssue) -> Dict[str, Any]:
        cache_attr = "_decoded_stay_meta"
        if not hasattr(obj, cache_attr):
            meta, reason = decode_stay_request_description(obj.description)
            setattr(obj, cache_attr, (meta, reason))
        return getattr(obj, cache_attr)[0]

    def _reason(self, obj: TenantIssue) -> str:
        self._meta(obj)
        return getattr(obj, "_decoded_stay_meta")[1]

    def get_tenantName(self, obj: TenantIssue) -> str:
        if obj.tenant:
            return obj.tenant.full_name or obj.tenant.mobile_number or "Tenant"
        return "Tenant"

    def get_type(self, obj: TenantIssue) -> str:
        return self.get_requestType(obj)

    def get_requestType(self, obj: TenantIssue) -> str:
        meta = self._meta(obj)
        req_type = meta.get("requestType")
        if req_type in ("Room Change", "Vacate Notice"):
            return str(req_type)
        raw = str(obj.category or "")
        if raw.startswith(STAY_REQ_CATEGORY_PREFIX):
            return raw[len(STAY_REQ_CATEGORY_PREFIX) :]
        return "Room Change"

    def get_currentFloor(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("currentFloor") or "")

    def get_currentRoom(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("currentRoom") or "")

    def get_currentBed(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("currentBed") or "")

    def get_currentSharing(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("currentSharing") or "")

    def get_requestedFloor(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("requestedFloor") or obj.floor or "")

    def get_requestedRoom(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("requestedRoom") or obj.room_number or "")

    def get_requestedBed(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("requestedBed") or obj.bed_number or "")

    def get_preferredSharing(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("preferredSharing") or "")

    def get_requestedSharing(self, obj: TenantIssue) -> str:
        return self.get_preferredSharing(obj)

    def get_roomAcType(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("roomAcType") or "Non-AC")

    def get_requestedRent(self, obj: TenantIssue) -> Any:
        return self._meta(obj).get("requestedRent")

    def get_effectiveDate(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("effectiveDate") or "")

    def get_effectiveTime(self, obj: TenantIssue) -> str:
        return str(self._meta(obj).get("effectiveTime") or self._meta(obj).get("vacatedTime") or "")

    def get_vacatedDate(self, obj: TenantIssue) -> str:
        eff = self.get_effectiveDate(obj)
        if eff:
            return eff
        if obj.resolved_at:
            local_dt = timezone.localtime(obj.resolved_at) if timezone.is_aware(obj.resolved_at) else obj.resolved_at
            return local_dt.strftime("%Y-%m-%d")
        return ""

    def get_vacatedTime(self, obj: TenantIssue) -> str:
        explicit = self.get_effectiveTime(obj)
        if explicit:
            return explicit
        if obj.resolved_at and str(obj.status).lower() == "approved":
            local_dt = timezone.localtime(obj.resolved_at) if timezone.is_aware(obj.resolved_at) else obj.resolved_at
            return local_dt.strftime("%I:%M %p")
        return ""

    def get_target(self, obj: TenantIssue) -> str:
        req_type = self.get_requestType(obj)
        if req_type == "Room Change":
            parts = [
                self.get_requestedFloor(obj),
                f"Room {self.get_requestedRoom(obj)}" if self.get_requestedRoom(obj) else "",
                self.get_requestedBed(obj),
            ]
            base = " • ".join(p for p in parts if p)
            sharing = self.get_preferredSharing(obj)
            ac_type = self.get_roomAcType(obj)
            suffix = f" ({sharing}{f' • {ac_type}' if ac_type else ''})" if sharing else ""
            return f"{base}{suffix}".strip() or obj.title
        eff = self.get_effectiveDate(obj)
        return f"Notice Period: Move out by {eff}" if eff else "Vacate Notice"

    def get_reason(self, obj: TenantIssue) -> str:
        return self._reason(obj)

    def get_dateSubmitted(self, obj: TenantIssue) -> str:
        if obj.created_at:
            local_dt = (
                timezone.localtime(obj.created_at)
                if timezone.is_aware(obj.created_at)
                else obj.created_at
            )
            return local_dt.strftime("%d %b %Y, %I:%M %p")
        return ""

    def get_createdAt(self, obj: TenantIssue) -> str:
        return self.get_dateSubmitted(obj)
