"""Serializers for Owner aggregate."""
from __future__ import annotations

from rest_framework import serializers
from apps.owners.infrastructure.models import Owner


class OwnerProfileSerializer(serializers.ModelSerializer):
    ownerId = serializers.CharField(source="owner_id", read_only=True)
    mobileNumber = serializers.CharField(source="mobile_number", read_only=True)
    fullName = serializers.CharField(source="full_name")
    idType = serializers.CharField(source="id_type", read_only=True)
    idNumber = serializers.CharField(source="id_number", read_only=True)
    profileImage = serializers.CharField(source="profile_image", read_only=True)
    kycStatus = serializers.CharField(source="kyc_status", read_only=True)
    isVerified = serializers.BooleanField(source="is_verified", read_only=True)
    emergencyContact = serializers.CharField(source="emergency_contact")
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = Owner
        fields = [
            "id",
            "ownerId",
            "mobileNumber",
            "fullName",
            "idType",
            "idNumber",
            "profileImage",
            "kycStatus",
            "status",
            "isVerified",
            "emergencyContact",
            "createdAt",
        ]


class UpdateOwnerProfileSerializer(serializers.Serializer):
    fullName = serializers.CharField(required=False, allow_blank=True)
    name = serializers.CharField(required=False, allow_blank=True)
    emergencyContact = serializers.CharField(required=False, allow_blank=True)
    profileImage = serializers.CharField(required=False, allow_blank=True)
    image = serializers.CharField(required=False, allow_blank=True)
    idType = serializers.CharField(required=False, allow_blank=True)
    idNumber = serializers.CharField(required=False, allow_blank=True)


__all__ = ["OwnerProfileSerializer", "UpdateOwnerProfileSerializer"]
