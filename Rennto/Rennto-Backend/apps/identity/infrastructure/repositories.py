"""Repositories for User, OtpRequest, UserSession, and Outbox persistence."""
from __future__ import annotations

import hashlib
from datetime import timedelta
from typing import Any, Dict, List, Optional
from django.conf import settings
from django.contrib.auth.hashers import check_password, make_password
from django.utils import timezone

from apps.core.models import DomainEventOutbox
from apps.identity.models import OtpRequest, User, UserSession


class OutboxRepository:
    """Persists domain events in transactional outbox."""

    @staticmethod
    def record_event(
        event_name: str,
        aggregate_type: str,
        aggregate_id: str,
        payload: Dict[str, Any],
    ) -> DomainEventOutbox:
        return DomainEventOutbox.objects.create(
            event_name=event_name,
            aggregate_type=aggregate_type,
            aggregate_id=str(aggregate_id),
            payload=payload,
        )


class UserRepository:
    """Data access layer for User entity."""

    @staticmethod
    def get_by_mobile(mobile: str, role: Optional[str] = None) -> Optional[User]:
        qs = User.objects.filter(mobile=mobile)
        if role:
            qs = qs.filter(role=role.strip().upper())
        return qs.first()

    @staticmethod
    def get_by_id(user_id: str) -> Optional[User]:
        return User.objects.filter(id=user_id).first()

    @staticmethod
    def create_user(
        mobile: str,
        role: str,
    ) -> User:
        return User.objects.create_user(
            mobile=mobile,
            role=role,
            status=User.Status.ACTIVE,
        )

    @staticmethod
    def update_verification(user: User, is_verified: bool = True) -> User:
        user.is_mobile_verified = is_verified
        user.save(update_fields=["is_mobile_verified", "updated_at"])
        return user

    @staticmethod
    def update_profile(user: User) -> User:
        user.save(update_fields=["updated_at"])
        return user

    @staticmethod
    def soft_delete(user: User) -> None:
        user.soft_delete()


class OtpRepository:
    """Data access layer for OTP challenges."""

    @staticmethod
    def create_otp(
        mobile: str,
        otp_code: str,
        purpose: str,
        expiry_minutes: Optional[int] = None,
        max_attempts: Optional[int] = None,
    ) -> OtpRequest:
        if expiry_minutes is None:
            expiry_minutes = getattr(settings, "OTP_EXPIRY_MINUTES", 5)
        if max_attempts is None:
            max_attempts = getattr(settings, "OTP_MAX_ATTEMPTS", 5)
        otp_hash = make_password(otp_code)
        expires_at = timezone.now() + timedelta(minutes=expiry_minutes)
        # Invalidate previous unused OTPs for this mobile & purpose
        OtpRequest.objects.filter(
            mobile=mobile,
            purpose=purpose,
            is_used=False,
        ).update(is_used=True)

        return OtpRequest.objects.create(
            mobile=mobile,
            otp_hash=otp_hash,
            purpose=purpose,
            expires_at=expires_at,
            attempts=0,
            max_attempts=max_attempts,
            is_used=False,
        )

    @staticmethod
    def get_latest_valid_otp(mobile: str, purpose: Optional[str] = None) -> Optional[OtpRequest]:
        now = timezone.now()
        qs = OtpRequest.objects.filter(
            mobile=mobile,
            is_used=False,
            expires_at__gt=now,
        )
        if purpose and purpose != "ANY":
            return qs.filter(purpose=purpose).order_by("-created_at").first()
        return qs.order_by("-created_at").first()

    @staticmethod
    def increment_attempt(otp_record: OtpRequest) -> None:
        otp_record.attempts += 1
        if otp_record.attempts >= otp_record.max_attempts:
            otp_record.is_used = True
        otp_record.save(update_fields=["attempts", "is_used", "updated_at"])

    @staticmethod
    def mark_used(otp_record: OtpRequest, *, verified: bool = False) -> None:
        otp_record.is_used = True
        update_fields = ["is_used", "updated_at"]
        if verified:
            otp_record.verified_at = timezone.now()
            update_fields.append("verified_at")
        otp_record.save(update_fields=update_fields)

    @staticmethod
    def has_recent_verified_otp(mobile: str, minutes: int = 30) -> bool:
        cutoff = timezone.now() - timedelta(minutes=minutes)
        return OtpRequest.objects.filter(
            mobile=mobile,
            is_used=True,
            verified_at__isnull=False,
            verified_at__gte=cutoff,
        ).exists()


class SessionRepository:
    """Data access layer for UserSession tracking."""

    @staticmethod
    def create_session(
        user: User,
        refresh_token_jti: str,
        ip_address: Optional[str] = None,
        user_agent: str = "",
    ) -> UserSession:
        return UserSession.objects.create(
            user=user,
            refresh_token_jti=refresh_token_jti,
            ip_address=ip_address,
            user_agent=user_agent,
            is_active=True,
        )

    @staticmethod
    def get_active_sessions(user: User) -> List[UserSession]:
        return list(
            UserSession.objects.filter(user=user, is_active=True).order_by("-created_at")
        )

    @staticmethod
    def get_session_by_id(session_id: str, user: User) -> Optional[UserSession]:
        return UserSession.objects.filter(id=session_id, user=user, is_active=True).first()

    @staticmethod
    def terminate_session(session: UserSession) -> None:
        session.is_active = False
        session.save(update_fields=["is_active", "updated_at"])

    @staticmethod
    def terminate_by_jti(refresh_token_jti: str) -> None:
        UserSession.objects.filter(refresh_token_jti=refresh_token_jti).update(
            is_active=False
        )

