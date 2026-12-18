"""Validators for Identity credentials, OTP, and user registration."""
from __future__ import annotations

import re
from shared.exceptions import ValidationError

VALID_ROLES = {"OWNER", "TENANT", "ADMIN"}


def validate_mobile_number(mobile: str) -> str:
    """Validate and normalize standard 10-digit mobile number."""
    if not mobile:
        raise ValidationError(message="Mobile number is required.")
    digits = re.sub(r"\D", "", mobile)
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    if len(digits) != 10:
        raise ValidationError(message="Mobile number must be exactly 10 digits.")
    return f"+91{digits}"


def validate_otp_code(otp: str) -> str:
    """Validate 4-digit numeric OTP code."""
    cleaned = (otp or "").strip()
    if not cleaned.isdigit() or len(cleaned) != 4:
        raise ValidationError(message="OTP must be a 4-digit number.")
    return cleaned


def validate_user_role(role: str) -> str:
    """Validate user role against permitted Role choices."""
    role_upper = (role or "").upper().strip()
    if role_upper not in VALID_ROLES:
        raise ValidationError(
            message=f"Invalid role '{role}'. Allowed roles: {', '.join(sorted(VALID_ROLES))}."
        )
    return role_upper


