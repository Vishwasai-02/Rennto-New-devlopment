"""Serializers for Identity and Authentication endpoints supporting all frontend field variations."""
from __future__ import annotations

from rest_framework import serializers
from apps.identity.models import OtpRequest, User


class RegisterRequestSerializer(serializers.Serializer):
    """
    Handles user registration from both Web and Mobile frontends.
    Accepts every field and step from Owner and Tenant registration forms:
    - User/Auth: mobile, phone, email, password, role
    - Identity: fullName, full_name, name, ownerName
    - Owner ID Proof: selectedIdType, idType, id_type, idNumber, id_number
    - Stay Details: selectedStayType, stayType, stay_type, propertyName, location, locationName, stayCategory, stay_category
    - Facilities & Pricing: selectedFacilities, facilities, basicRent, basic_rent
    - Media: coverImage, cover_image, galleryImages, gallery_images
    - Building Floors & Layout: totalFloorsInput, totalFloors, total_floors, floors, layout_data
    - Tenant specific: emergencyContact, emergency_contact
    """
    mobile = serializers.CharField(max_length=25, required=False)
    phone = serializers.CharField(max_length=25, required=False)
    role = serializers.CharField(required=False, default=User.Role.TENANT)

    # Names
    fullName = serializers.CharField(required=False, allow_blank=True, default="")
    full_name = serializers.CharField(required=False, allow_blank=True, default="")
    name = serializers.CharField(required=False, allow_blank=True, default="")
    ownerName = serializers.CharField(required=False, allow_blank=True, default="")

    # Owner KYC / ID proof fields
    selectedIdType = serializers.CharField(required=False, allow_blank=True, default="")
    idType = serializers.CharField(required=False, allow_blank=True, default="")
    id_type = serializers.CharField(required=False, allow_blank=True, default="")
    idNumber = serializers.CharField(required=False, allow_blank=True, default="")
    id_number = serializers.CharField(required=False, allow_blank=True, default="")

    # Stay Details fields
    selectedStayType = serializers.CharField(required=False, allow_blank=True, default="")
    stayType = serializers.CharField(required=False, allow_blank=True, default="")
    stay_type = serializers.CharField(required=False, allow_blank=True, default="")
    propertyName = serializers.CharField(required=False, allow_blank=True, default="")
    property_name = serializers.CharField(required=False, allow_blank=True, default="")
    location = serializers.CharField(required=False, allow_blank=True, default="")
    locationName = serializers.CharField(required=False, allow_blank=True, default="")
    stayCategory = serializers.CharField(required=False, allow_blank=True, default="")
    stay_category = serializers.CharField(required=False, allow_blank=True, default="")

    # Facilities & Rent
    selectedFacilities = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    facilities = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    basicRent = serializers.CharField(required=False, allow_blank=True, default="0")
    basic_rent = serializers.CharField(required=False, allow_blank=True, default="0")
    deposit = serializers.CharField(required=False, allow_blank=True, default="0")
    depositAmount = serializers.CharField(required=False, allow_blank=True, default="0")
    deposit_amount = serializers.CharField(required=False, allow_blank=True, default="0")
    securityDeposit = serializers.CharField(required=False, allow_blank=True, default="0")
    security_deposit = serializers.CharField(required=False, allow_blank=True, default="0")
    acExtraCharge = serializers.CharField(required=False, allow_blank=True, default="0")
    ac_extra_charge = serializers.CharField(required=False, allow_blank=True, default="0")
    acCharges = serializers.CharField(required=False, allow_blank=True, default="0")
    ac_charges = serializers.CharField(required=False, allow_blank=True, default="0")
    acCost = serializers.CharField(required=False, allow_blank=True, default="0")
    ac_cost = serializers.CharField(required=False, allow_blank=True, default="0")

    # Media
    coverImage = serializers.CharField(required=False, allow_blank=True, default="")
    cover_image = serializers.CharField(required=False, allow_blank=True, default="")
    galleryImages = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    gallery_images = serializers.ListField(child=serializers.CharField(), required=False, default=list)

    # Floors & Layout
    totalFloorsInput = serializers.CharField(required=False, allow_blank=True, default="0")
    totalFloors = serializers.IntegerField(required=False, default=0)
    total_floors = serializers.IntegerField(required=False, default=0)
    floors = serializers.ListField(required=False, default=list)
    layout_data = serializers.ListField(required=False, default=list)

    # Tenant specific
    emergencyContact = serializers.CharField(required=False, allow_blank=True, default="")
    emergency_contact = serializers.CharField(required=False, allow_blank=True, default="")

    def validate(self, attrs):
        # Resolve mobile from either 'mobile' or 'phone'
        resolved_mobile = attrs.get("mobile") or attrs.get("phone")
        if not resolved_mobile:
            raise serializers.ValidationError({"mobile": "Mobile number is required (field 'mobile' or 'phone')."})
        attrs["mobile"] = str(resolved_mobile).strip()

        # Resolve full name from any alias
        resolved_name = (
            attrs.get("fullName")
            or attrs.get("full_name")
            or attrs.get("ownerName")
            or attrs.get("name")
            or ""
        )
        attrs["fullName"] = str(resolved_name).strip()

        # Auto-detect role as OWNER if stay or owner ID fields are present
        has_owner_fields = bool(
            attrs.get("selectedStayType")
            or attrs.get("stayType")
            or attrs.get("propertyName")
            or attrs.get("selectedIdType")
            or attrs.get("floors")
        )
        raw_role = attrs.get("role")
        if not raw_role or raw_role == User.Role.TENANT:
            if has_owner_fields:
                attrs["role"] = User.Role.OWNER
            else:
                attrs["role"] = User.Role.TENANT
        else:
            normalized_role = str(raw_role).upper()
            attrs["role"] = normalized_role if normalized_role in (User.Role.OWNER, User.Role.TENANT) else User.Role.TENANT

        # Normalize ID proof
        attrs["id_type"] = attrs.get("id_type") or attrs.get("selectedIdType") or attrs.get("idType") or ""
        attrs["id_number"] = attrs.get("id_number") or attrs.get("idNumber") or ""

        # Normalize Stay Details
        attrs["stay_type"] = attrs.get("stay_type") or attrs.get("selectedStayType") or attrs.get("stayType") or "Hostel"
        prop_n = attrs.get("propertyName") or attrs.get("property_name")
        if not prop_n and attrs.get("name") and attrs.get("name") != attrs.get("fullName"):
            prop_n = attrs.get("name")
        attrs["propertyName"] = prop_n or (f"{resolved_name}'s Stay" if resolved_name else "My Stay Property")
        attrs["property_name"] = attrs["propertyName"]
        attrs["location"] = attrs.get("location") or attrs.get("locationName") or ""
        attrs["stay_category"] = attrs.get("stay_category") or attrs.get("stayCategory") or "Boys"
        attrs["facilities"] = attrs.get("selectedFacilities") or attrs.get("facilities") or []
        attrs["basic_rent"] = attrs.get("basicRent") or attrs.get("basic_rent") or "0"
        attrs["deposit"] = (
            attrs.get("deposit")
            or attrs.get("depositAmount")
            or attrs.get("deposit_amount")
            or attrs.get("securityDeposit")
            or attrs.get("security_deposit")
            or "0"
        )
        attrs["ac_extra_charge"] = (
            attrs.get("acExtraCharge")
            or attrs.get("ac_extra_charge")
            or attrs.get("acCharges")
            or attrs.get("ac_charges")
            or attrs.get("acCost")
            or attrs.get("ac_cost")
            or "0"
        )
        attrs["cover_image"] = attrs.get("coverImage") or attrs.get("cover_image") or ""
        attrs["gallery_images"] = attrs.get("galleryImages") or attrs.get("gallery_images") or []
        attrs["floors"] = attrs.get("floors") or attrs.get("layout_data") or []
        attrs["emergency_contact"] = attrs.get("emergencyContact") or attrs.get("emergency_contact") or ""

        return attrs


class SendOtpRequestSerializer(serializers.Serializer):
    """Sends OTP to mobile or phone."""
    mobile = serializers.CharField(max_length=25, required=False)
    phone = serializers.CharField(max_length=25, required=False)
    purpose = serializers.CharField(required=False, default=OtpRequest.Purpose.REGISTRATION)

    def validate(self, attrs):
        resolved_mobile = attrs.get("mobile") or attrs.get("phone")
        if not resolved_mobile:
            raise serializers.ValidationError({"mobile": "Mobile number is required (field 'mobile' or 'phone')."})
        attrs["mobile"] = str(resolved_mobile).strip()

        purpose_val = attrs.get("purpose", OtpRequest.Purpose.REGISTRATION).upper()
        valid_purposes = {OtpRequest.Purpose.REGISTRATION, OtpRequest.Purpose.LOGIN, OtpRequest.Purpose.VERIFICATION}
        attrs["purpose"] = purpose_val if purpose_val in valid_purposes else OtpRequest.Purpose.REGISTRATION
        return attrs


class VerifyOtpRequestSerializer(serializers.Serializer):
    """Verifies OTP using mobile/phone and otp/code."""
    mobile = serializers.CharField(max_length=25, required=False)
    phone = serializers.CharField(max_length=25, required=False)
    otp = serializers.CharField(max_length=10, required=False)
    code = serializers.CharField(max_length=10, required=False)
    purpose = serializers.CharField(required=False, default=OtpRequest.Purpose.REGISTRATION)
    role = serializers.CharField(max_length=20, required=False, allow_blank=True, default="")

    def validate(self, attrs):
        resolved_mobile = attrs.get("mobile") or attrs.get("phone")
        if not resolved_mobile:
            raise serializers.ValidationError({"mobile": "Mobile number is required (field 'mobile' or 'phone')."})
        attrs["mobile"] = str(resolved_mobile).strip()

        resolved_otp = attrs.get("otp") or attrs.get("code")
        if not resolved_otp:
            raise serializers.ValidationError({"otp": "OTP code is required (field 'otp' or 'code')."})
        attrs["otp"] = str(resolved_otp).strip()

        purpose_val = attrs.get("purpose", OtpRequest.Purpose.REGISTRATION).upper()
        valid_purposes = {OtpRequest.Purpose.REGISTRATION, OtpRequest.Purpose.LOGIN, OtpRequest.Purpose.VERIFICATION}
        attrs["purpose"] = purpose_val if purpose_val in valid_purposes else OtpRequest.Purpose.REGISTRATION
        attrs["role"] = str(attrs.get("role") or "").strip().upper()
        return attrs


class LoginRequestSerializer(serializers.Serializer):
    """Login endpoint supporting mobile / phone with OTP or password verification."""
    mobile = serializers.CharField(max_length=25, required=False)
    phone = serializers.CharField(max_length=25, required=False)
    password = serializers.CharField(required=False, allow_blank=True, default="")
    otp = serializers.CharField(required=False, allow_blank=True, default="")
    role = serializers.CharField(max_length=20, required=False, allow_blank=True, default="")

    def validate(self, attrs):
        resolved_identifier = attrs.get("mobile") or attrs.get("phone")
        if not resolved_identifier:
            raise serializers.ValidationError({"mobile": "Mobile number is required."})
        attrs["mobile"] = str(resolved_identifier).strip()
        attrs["role"] = str(attrs.get("role") or "").strip().upper()

        if not attrs.get("otp") and not attrs.get("password"):
            raise serializers.ValidationError({"otp": "OTP code or password is required to log in."})

        return attrs


class CheckUserRequestSerializer(serializers.Serializer):
    """Checks whether a mobile number or phone is already registered as an Owner or Tenant."""
    mobile = serializers.CharField(max_length=25, required=False)
    phone = serializers.CharField(max_length=25, required=False)
    role = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        resolved_mobile = attrs.get("mobile") or attrs.get("phone")
        if not resolved_mobile:
            raise serializers.ValidationError({"mobile": "Mobile number or phone is required."})
        attrs["mobile"] = str(resolved_mobile).strip()
        attrs["role"] = str(attrs.get("role") or "").strip().upper()
        return attrs


class TokenRefreshRequestSerializer(serializers.Serializer):
    refresh = serializers.CharField(required=True)


class LogoutRequestSerializer(serializers.Serializer):
    refresh = serializers.CharField(required=True)


class UpdateUserRequestSerializer(serializers.Serializer):
    status = serializers.CharField(required=False)


class UserSessionResponseSerializer(serializers.Serializer):
    id = serializers.UUIDField()
    ipAddress = serializers.CharField(allow_null=True)
    userAgent = serializers.CharField(allow_blank=True)
    createdAt = serializers.DateTimeField()
    isActive = serializers.BooleanField()

