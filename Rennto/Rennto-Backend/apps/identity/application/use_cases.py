"""Application use cases for Identity bounded context."""
from __future__ import annotations

from typing import Any, Dict, Tuple
from apps.identity.services.auth_service import (
    authenticate_user_use_case,
    check_user_use_case,
    logout_user_use_case,
    refresh_access_token_use_case,
    register_user_use_case,
    send_otp_use_case,
    update_user_profile_use_case,
    verify_otp_use_case,
)
from apps.identity.services.session_service import (
    get_user_sessions_use_case,
    make_jwt_for_user,
    revoke_session_use_case,
)

__all__ = [
    "register_user_use_case",
    "send_otp_use_case",
    "verify_otp_use_case",
    "authenticate_user_use_case",
    "check_user_use_case",
    "refresh_access_token_use_case",
    "logout_user_use_case",
    "update_user_profile_use_case",
    "get_user_sessions_use_case",
    "revoke_session_use_case",
    "make_jwt_for_user",
]
