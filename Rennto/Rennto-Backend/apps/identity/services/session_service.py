"""Session, Token, and User Profile services."""
from __future__ import annotations

from typing import Any, Dict, List, Optional
from django.db import transaction
from rest_framework_simplejwt.tokens import RefreshToken, TokenError

from apps.identity.models import User
from apps.identity.infrastructure.models import OtpRequest, UserSession
from apps.identity.infrastructure.repositories import SessionRepository, UserRepository
from shared.exceptions import AuthenticationError, ResourceNotFoundError


def make_jwt_for_user(user: User, role: Optional[str] = None) -> RefreshToken:
    """Issue a JWT RefreshToken pair with role-based claims embedded."""
    refresh = RefreshToken.for_user(user)
    active_role = (role or getattr(user, "role", "TENANT")).upper()
    refresh["role"] = active_role
    refresh["mobile"] = getattr(user, "mobile", "")
    refresh["isVerified"] = getattr(user, "is_mobile_verified", False)
    return refresh


def refresh_token_use_case(refresh_token_str: str) -> Dict[str, Any]:
    """Execute refresh token rotation and issue fresh token pair."""
    try:
        old_token = RefreshToken(refresh_token_str)
        user_id = old_token.payload.get("user_id") or old_token.payload.get("userId")
        user = UserRepository.get_by_id(user_id)
        if not user or not user.is_active:
            raise AuthenticationError(message="User is invalid or inactive.")

        old_jti = old_token.payload.get("jti")
        SessionRepository.terminate_by_jti(old_jti)

        # Blacklist old refresh token
        old_token.blacklist()

        # Preserve the active role claim from the rotated refresh token
        token_role = old_token.payload.get("role")
        new_refresh = make_jwt_for_user(user, role=token_role)
        new_refresh_jti = new_refresh.payload.get("jti", "")

        SessionRepository.create_session(
            user=user,
            refresh_token_jti=new_refresh_jti,
        )

        return {
            "accessToken": str(new_refresh.access_token),
            "refreshToken": str(new_refresh),
            "tokenType": "Bearer",
        }
    except TokenError as exc:
        raise AuthenticationError(message=f"Token is invalid or expired: {exc}")


def logout_use_case(refresh_token_str: str) -> Dict[str, Any]:
    """Blacklist refresh token and invalidate user session."""
    try:
        token = RefreshToken(refresh_token_str)
        jti = token.payload.get("jti")
        if jti:
            SessionRepository.terminate_by_jti(jti)
        token.blacklist()
        return {"message": "Logged out successfully."}
    except TokenError:
        return {"message": "Session terminated."}


def get_user_profile_use_case(user: User) -> Dict[str, Any]:
    """Return current user profile data."""
    return {
        "id": str(user.id),
        "mobile": user.mobile,
        "role": user.role,
        "isMobileVerified": user.is_mobile_verified,
        "status": user.status,
        "createdAt": user.created_at.isoformat(),
    }


def update_user_profile_use_case(user: User, data: Dict[str, Any]) -> Dict[str, Any]:
    """Update profile attributes on the user record."""
    status_val = data.get("status")
    if status_val and status_val.upper() in User.Status.values:
        user.status = status_val.upper()
    UserRepository.update_profile(user)
    return get_user_profile_use_case(user)


def delete_user_account_use_case(user: User) -> Dict[str, Any]:
    """Permanently delete user account and all associated owner/tenant/property data."""
    from apps.owners.models import Owner
    from apps.properties.models import Property
    from apps.tenants.models import Tenant, TenantIssue, TenantJoiningRequest, TenantScheduledVisit

    mobile = getattr(user, "mobile", "") or ""
    digits = "".join(filter(str.isdigit, str(mobile)))[-10:]

    with transaction.atomic():
        owner = Owner.objects.filter(user=user).first()
        if owner:
            # Property.owner uses on_delete=PROTECT, so delete owned properties first
            Property.objects.filter(owner=owner).delete()
            TenantJoiningRequest.objects.filter(owner=owner).delete()
            TenantScheduledVisit.objects.filter(owner=owner).delete()
            TenantIssue.objects.filter(owner=owner).delete()
            owner.delete()

        tenant = Tenant.objects.filter(user=user).first()
        if tenant:
            TenantJoiningRequest.objects.filter(tenant=tenant).delete()
            TenantScheduledVisit.objects.filter(tenant=tenant).delete()
            TenantIssue.objects.filter(tenant=tenant).delete()
            tenant.delete()

        if mobile:
            OtpRequest.objects.filter(mobile=mobile).delete()
        if digits:
            OtpRequest.objects.filter(mobile__endswith=digits).delete()
        UserSession.objects.filter(user=user).delete()

        try:
            from rest_framework_simplejwt.token_blacklist.models import OutstandingToken
            OutstandingToken.objects.filter(user=user).delete()
        except Exception:
            pass

        user.delete()

    return {"message": "Account and all associated data permanently deleted."}


def get_user_sessions_use_case(user: User) -> List[Dict[str, Any]]:
    """Retrieve all active sessions for authenticated user."""
    sessions = SessionRepository.get_active_sessions(user)
    return [
        {
            "id": str(s.id),
            "ipAddress": s.ip_address,
            "userAgent": s.user_agent,
            "createdAt": s.created_at.isoformat(),
            "isActive": s.is_active,
        }
        for s in sessions
    ]


def terminate_session_use_case(user: User, session_id: str) -> Dict[str, Any]:
    """Terminate specific active session."""
    session = SessionRepository.get_session_by_id(session_id, user)
    if not session:
        raise ResourceNotFoundError(message="Session not found or already terminated.")
    SessionRepository.terminate_session(session)
    return {"message": "Session terminated successfully."}

