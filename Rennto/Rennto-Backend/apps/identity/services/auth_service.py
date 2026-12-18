"""Authentication, Registration, and OTP Verification services."""
from __future__ import annotations

from typing import Any, Callable, Dict, List, Optional
from django.conf import settings
from django.contrib.auth.hashers import check_password
from django.db import transaction
from django.utils import timezone
from rest_framework_simplejwt.tokens import RefreshToken

from apps.identity.domain.events import UserLoggedIn, UserRegistered, UserVerified
from apps.identity.models import OtpRequest, User, UserSession
from apps.identity.infrastructure.repositories import (
    OtpRepository,
    OutboxRepository,
    SessionRepository,
    UserRepository,
)
from apps.owners.services import register_owner_use_case, verify_owner_use_case
from apps.owners.repositories import OwnerRepository
from apps.tenants.services import register_tenant_use_case, verify_tenant_use_case
from apps.tenants.repositories import TenantRepository
from apps.identity.services.session_service import make_jwt_for_user
from shared.exceptions import (
    AuthenticationError,
    AuthorizationError,
    RateLimitError,
    ResourceConflictError,
    ResourceNotFoundError,
    ValidationError,
)
from shared.otp.registry import get_otp_provider
from shared.utils import normalize_mobile
from apps.properties.application.use_cases import create_property_use_case

# Strategy pattern: Role registration dictionary routing
ROLE_REGISTRATION_MAP: Dict[str, Callable[..., Any]] = {
    User.Role.OWNER: register_owner_use_case,
    User.Role.TENANT: register_tenant_use_case,
}


def register_user_use_case(data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Handle user registration:
    1. Validates unique mobile number.
    2. Routes role creation via ROLE_REGISTRATION_MAP strategy dictionary.
    3. If Owner registration includes Stay / Floor details, creates initial Property aggregate.
    4. Emits UserRegistered domain event to outbox.
    5. Issues initial verification OTP.
    """
    mobile = normalize_mobile(data["mobile"])
    role = data.get("role", User.Role.TENANT).upper()

    if role not in ROLE_REGISTRATION_MAP:
        raise ValidationError(message=f"Invalid role '{role}'. Allowed roles: OWNER, TENANT.")

    existing_user = UserRepository.get_by_mobile(mobile, role=role)
    if role == User.Role.OWNER:
        if OwnerRepository.get_by_mobile(mobile) or existing_user:
            raise ResourceConflictError(message=f"An Owner account with mobile '{mobile}' already exists.")
    elif role == User.Role.TENANT:
        if TenantRepository.get_by_mobile(mobile) or existing_user:
            raise ResourceConflictError(message=f"A Tenant account with mobile '{mobile}' already exists.")

    with transaction.atomic():
        user = UserRepository.create_user(
            mobile=mobile,
            role=role,
        )

        # Route role to the appropriate use case using dictionary mapping
        role_use_case = ROLE_REGISTRATION_MAP[role]
        extra_data = {
            k: v for k, v in data.items()
            if k not in ("user", "mobile", "mobile_number", "full_name", "fullName")
        }
        role_profile = role_use_case(
            user=user,
            mobile_number=mobile,
            full_name=data.get("fullName", ""),
            **extra_data,
        )

        # Check if user genuinely verified an OTP recently on the server (pre-registration flow)
        already_verified = OtpRepository.has_recent_verified_otp(mobile)

        if already_verified and not user.is_mobile_verified:
            user.is_mobile_verified = True
            user.status = User.Status.ACTIVE
            user.save(update_fields=["is_mobile_verified", "status", "updated_at"])
            if hasattr(role_profile, "is_verified"):
                role_profile.is_verified = True
                role_profile.save(update_fields=["is_verified", "updated_at"])

        # If Owner registration includes Stay Details or Floors, create the initial Property
        created_property = None
        if role == User.Role.OWNER:
            has_property_data = bool(
                data.get("propertyName")
                or data.get("selectedStayType")
                or data.get("stay_type")
                or data.get("location")
                or data.get("floors")
            )
            if has_property_data:
                prop_data = (
                    {**data, "status": data.get("status") or "ACTIVE"}
                    if user.is_mobile_verified
                    else data
                )
                created_property = create_property_use_case(owner_mobile=mobile, data=prop_data)

        # Emit domain event via transactional outbox
        event = UserRegistered(
            user_id=str(user.id),
            mobile=mobile,
            role=role,
        )
        OutboxRepository.record_event(
            event_name="UserRegistered",
            aggregate_type="User",
            aggregate_id=str(user.id),
            payload=event.to_dict(),
        )

        # Generate and dispatch initial OTP ONLY IF user has NOT verified their mobile yet
        initial_demo_otp = None
        if not user.is_mobile_verified:
            otp_provider = get_otp_provider()
            otp_code = otp_provider.generate_otp()
            OtpRepository.create_otp(
                mobile=mobile,
                otp_code=otp_code,
                purpose=OtpRequest.Purpose.REGISTRATION,
                expiry_minutes=getattr(settings, "OTP_EXPIRY_MINUTES", 5),
                max_attempts=getattr(settings, "OTP_MAX_ATTEMPTS", 5),
            )
            otp_provider.send_otp(mobile=mobile, otp=otp_code, purpose="REGISTRATION")
            initial_demo_otp = otp_code

    res = {
        "userId": str(user.id),
        "mobile": mobile,
        "role": role,
        "verificationRequired": not user.is_mobile_verified,
        "verificationMethod": "OTP",
    }
    if user.is_mobile_verified:
        refresh = make_jwt_for_user(user, role=role)
        res["accessToken"] = str(refresh.access_token)
        res["refreshToken"] = str(refresh)
    if initial_demo_otp and getattr(settings, "OTP_PROVIDER", "demo").lower() == "demo":
        res["demoOtp"] = initial_demo_otp
    if created_property:
        res["propertyId"] = str(created_property.id)
        res["propertyCode"] = created_property.property_code

    return res


def send_otp_use_case(mobile_raw: str, purpose: str) -> Dict[str, Any]:
    """Generate and dispatch OTP with rate limiting and expiration."""
    mobile = normalize_mobile(mobile_raw)
    valid_purposes = {p.value for p in OtpRequest.Purpose}
    normalized_purpose = purpose.upper()
    if normalized_purpose not in valid_purposes:
        raise ValidationError(message=f"Invalid OTP purpose '{purpose}'.")

    # Per-phone rate limiting: enforce cooldown between OTP resends
    cooldown = getattr(settings, "OTP_RESEND_COOLDOWN_SECONDS", 60)
    if getattr(settings, "DEBUG", False):
        cooldown = 10  # shorter cooldown in dev
    recent_otp = (
        OtpRequest.objects.filter(
            mobile=mobile,
            created_at__gte=timezone.now() - timezone.timedelta(seconds=cooldown),
        )
        .order_by("-created_at")
        .first()
    )
    if recent_otp:
        raise RateLimitError(message=f"Please wait {cooldown} seconds before requesting another OTP.")

    otp_provider = get_otp_provider()
    otp_code = otp_provider.generate_otp()

    expiry_minutes = getattr(settings, "OTP_EXPIRY_MINUTES", 5)
    max_attempts = getattr(settings, "OTP_MAX_ATTEMPTS", 5)

    OtpRepository.create_otp(
        mobile=mobile,
        otp_code=otp_code,
        purpose=normalized_purpose,
        expiry_minutes=expiry_minutes,
        max_attempts=max_attempts,
    )
    otp_provider.send_otp(mobile=mobile, otp=otp_code, purpose=normalized_purpose)

    response_data = {
        "message": "OTP sent successfully.",
        "expiresIn": expiry_minutes * 60,
    }
    if getattr(settings, "OTP_PROVIDER", "demo").lower() == "demo":
        response_data["demoOtp"] = otp_code

    return response_data


def _verify_otp_challenge(
    otp_record: Optional[OtpRequest],
    otp_code: str,
    *,
    error_cls: type[Exception] = ValidationError,
) -> OtpRequest:
    """Validate an OTP challenge with attempt limits and mark it verified on success."""
    if not otp_record:
        raise error_cls(message="OTP has expired or is invalid. Please request a new one.")

    if otp_record.attempts >= otp_record.max_attempts:
        OtpRepository.mark_used(otp_record)
        raise error_cls(message="Maximum OTP attempts exceeded. Please request a new OTP.")

    if not check_password(otp_code, otp_record.otp_hash):
        OtpRepository.increment_attempt(otp_record)
        remaining = max(0, otp_record.max_attempts - otp_record.attempts)
        raise error_cls(message=f"Invalid OTP code. {remaining} attempt(s) remaining.")

    OtpRepository.mark_used(otp_record, verified=True)
    return otp_record


def verify_otp_use_case(
    mobile_raw: str,
    otp_code: str,
    purpose: str = "REGISTRATION",
    role: str = "",
    ip_address: Optional[str] = None,
    user_agent: str = "",
) -> Dict[str, Any]:
    """
    Verify OTP challenge:
    - Checks attempts & expiry
    - Marks user & owner/tenant profile as verified
    - Generates JWT access + refresh token
    - Creates active UserSession
    """
    mobile = normalize_mobile(mobile_raw)
    normalized_purpose = purpose.upper()

    otp_record = OtpRepository.get_latest_valid_otp(mobile, normalized_purpose)
    _verify_otp_challenge(otp_record, otp_code, error_cls=ValidationError)

    owner = OwnerRepository.get_by_mobile(mobile)
    tenant = TenantRepository.get_by_mobile(mobile)
    owner_user = UserRepository.get_by_mobile(mobile, role="OWNER")
    tenant_user = UserRepository.get_by_mobile(mobile, role="TENANT")
    legacy_user = UserRepository.get_by_mobile(mobile)
    is_owner_registered = owner is not None or owner_user is not None
    is_tenant_registered = tenant is not None or tenant_user is not None
    req_role = (role or "").strip().upper()
    if req_role == "OWNER":
        user = owner_user or legacy_user
    elif req_role == "TENANT":
        user = tenant_user or legacy_user
    else:
        user = owner_user or tenant_user or legacy_user

    # Enforce strict role-specific registration separation
    if req_role == "OWNER" and not is_owner_registered:
        return {
            "verified": True,
            "mobile": mobile,
            "role": "OWNER",
            "isRegistered": False,
            "isOwnerRegistered": False,
            "isTenantRegistered": is_tenant_registered,
            "message": "OTP verified successfully. Owner registration required.",
        }

    if req_role == "TENANT" and not is_tenant_registered:
        return {
            "verified": True,
            "mobile": mobile,
            "role": "TENANT",
            "isRegistered": False,
            "isTenantRegistered": False,
            "isOwnerRegistered": is_owner_registered,
            "message": "OTP verified successfully. Tenant registration required.",
        }

    if not user:
        return {
            "verified": True,
            "mobile": mobile,
            "role": req_role or None,
            "isRegistered": False,
            "isOwnerRegistered": False,
            "isTenantRegistered": False,
            "message": "OTP verified successfully. Please proceed with registration.",
        }

    active_role = req_role or ("OWNER" if is_owner_registered else ("TENANT" if is_tenant_registered else user.role))

    with transaction.atomic():
        user = UserRepository.update_verification(user, is_verified=True)

        if active_role == User.Role.OWNER and owner:
            verify_owner_use_case(owner)
        elif active_role == User.Role.TENANT and tenant:
            verify_tenant_use_case(tenant)

        event = UserVerified(
            user_id=str(user.id),
            mobile=user.mobile,
            role=active_role,
        )
        OutboxRepository.record_event(
            event_name="UserVerified",
            aggregate_type="User",
            aggregate_id=str(user.id),
            payload=event.to_dict(),
        )

        # Issue JWT tokens with role-based claims
        refresh = make_jwt_for_user(user, role=active_role)
        access_token = str(refresh.access_token)
        refresh_token = str(refresh)
        refresh_jti = refresh.payload.get("jti", "")

        session = SessionRepository.create_session(
            user=user,
            refresh_token_jti=refresh_jti,
            ip_address=ip_address,
            user_agent=user_agent,
        )

    active_profile = owner if active_role == User.Role.OWNER else (tenant if active_role == User.Role.TENANT else None)
    profile_name = getattr(active_profile, "full_name", "") if active_profile else ""

    return {
        "accessToken": access_token,
        "refreshToken": refresh_token,
        "tokenType": "Bearer",
        "sessionId": str(session.id),
        "isRegistered": True,
        "isOwnerRegistered": is_owner_registered,
        "isTenantRegistered": is_tenant_registered,
        "role": active_role,
        "user": {
            "id": str(user.id),
            "mobile": user.mobile,
            "role": active_role,
            "fullName": profile_name,
            "name": profile_name,
            "isMobileVerified": user.is_mobile_verified,
        },
    }


def login_use_case(
    mobile_raw: str,
    password: str = "",
    otp: str = "",
    role: str = "",
    ip_address: Optional[str] = None,
    user_agent: str = "",
    **kwargs: Any,
) -> Dict[str, Any]:
    """Authenticate user with mobile number and password or OTP."""
    mobile = normalize_mobile(mobile_raw)
    req_role = (role or kwargs.get("role", "")).strip().upper()
    owner = OwnerRepository.get_by_mobile(mobile)
    tenant = TenantRepository.get_by_mobile(mobile)
    owner_user = UserRepository.get_by_mobile(mobile, role="OWNER")
    tenant_user = UserRepository.get_by_mobile(mobile, role="TENANT")
    legacy_user = UserRepository.get_by_mobile(mobile)
    if req_role == "OWNER":
        user = owner_user or legacy_user
    elif req_role == "TENANT":
        user = tenant_user or legacy_user
    else:
        user = owner_user or tenant_user or legacy_user

    if not user:
        raise AuthenticationError(message="No account found with this mobile number.")

    if req_role == "OWNER" and not owner:
        raise AuthenticationError(message="No Owner account found with this mobile number. Please register as an Owner.")
    if req_role == "TENANT" and not tenant:
        raise AuthenticationError(message="No Tenant account found with this mobile number. Please register as a Tenant.")

    if user.status != User.Status.ACTIVE:
        raise AuthenticationError(message="Account is inactive or suspended.")

    if password:
        if not user.check_password(password):
            raise AuthenticationError(message="Invalid credentials. Check mobile and password.")
    elif otp:
        otp_record = (
            OtpRepository.get_latest_valid_otp(mobile, OtpRequest.Purpose.LOGIN)
            or OtpRepository.get_latest_valid_otp(mobile, OtpRequest.Purpose.REGISTRATION)
            or OtpRepository.get_latest_valid_otp(mobile, OtpRequest.Purpose.VERIFICATION)
        )
        _verify_otp_challenge(otp_record, otp, error_cls=AuthenticationError)
    else:
        raise AuthenticationError(message="Either password or OTP is required to login.")

    active_role = req_role or ("OWNER" if owner else ("TENANT" if tenant else user.role))
    refresh = make_jwt_for_user(user, role=active_role)
    access_token = str(refresh.access_token)
    refresh_token = str(refresh)
    refresh_jti = refresh.payload.get("jti", "")

    session = SessionRepository.create_session(
        user=user,
        refresh_token_jti=refresh_jti,
        ip_address=ip_address,
        user_agent=user_agent,
    )

    event = UserLoggedIn(
        user_id=str(user.id),
        mobile=user.mobile,
        session_id=str(session.id),
    )
    OutboxRepository.record_event(
        event_name="UserLoggedIn",
        aggregate_type="User",
        aggregate_id=str(user.id),
        payload=event.to_dict(),
    )

    active_profile = owner if active_role == User.Role.OWNER else (tenant if active_role == User.Role.TENANT else None)
    profile_name = getattr(active_profile, "full_name", "") if active_profile else ""

    return {
        "accessToken": access_token,
        "refreshToken": refresh_token,
        "tokenType": "Bearer",
        "sessionId": str(session.id),
        "isRegistered": True,
        "isOwnerRegistered": owner is not None,
        "isTenantRegistered": tenant is not None,
        "role": active_role,
        "user": {
            "id": str(user.id),
            "mobile": user.mobile,
            "role": active_role,
            "fullName": profile_name,
            "name": profile_name,
            "isMobileVerified": user.is_mobile_verified,
        },
    }


def check_user_registered_use_case(mobile_raw: str, role: str = "") -> Dict[str, Any]:
    """Check if a mobile number is registered as an Owner or Tenant."""
    mobile = normalize_mobile(mobile_raw)
    owner = OwnerRepository.get_by_mobile(mobile)
    tenant = TenantRepository.get_by_mobile(mobile)
    owner_user = UserRepository.get_by_mobile(mobile, role="OWNER")
    tenant_user = UserRepository.get_by_mobile(mobile, role="TENANT")
    legacy_user = UserRepository.get_by_mobile(mobile)

    has_owner = owner is not None or owner_user is not None
    has_tenant = tenant is not None or tenant_user is not None
    req_role = (role or "").strip().upper()

    if req_role == "OWNER":
        is_registered = has_owner
        resolved_role = "OWNER" if has_owner else None
        user = owner_user or (legacy_user if has_owner else None)
    elif req_role == "TENANT":
        is_registered = has_tenant
        resolved_role = "TENANT" if has_tenant else None
        user = tenant_user or (legacy_user if has_tenant else None)
    else:
        is_registered = has_owner or has_tenant or (legacy_user is not None)
        resolved_role = "OWNER" if has_owner else ("TENANT" if has_tenant else (legacy_user.role if legacy_user else None))
        user = owner_user or tenant_user or legacy_user

    return {
        "mobile": mobile,
        "isRegistered": is_registered,
        "isOwnerRegistered": has_owner,
        "isTenantRegistered": has_tenant,
        "role": resolved_role,
        "isMobileVerified": user.is_mobile_verified if user else False,
    }

