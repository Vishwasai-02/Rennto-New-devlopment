"""Input validation utilities for tenant registration and profile updates."""
from __future__ import annotations

import re
from shared.exceptions import ValidationError


def validate_tenant_mobile(mobile: str) -> str:
    """Validate and normalize Indian mobile phone number."""
    if not mobile:
        raise ValidationError(message="Mobile number cannot be empty.", field="mobileNumber")
    digits = re.sub(r"\D", "", mobile)
    if len(digits) == 10:
        return f"+91{digits}"
    if len(digits) == 12 and digits.startswith("91"):
        return f"+{digits}"
    raise ValidationError(
        message="Invalid mobile number format. Expected 10 digits or +91 prefix.",
        field="mobileNumber",
    )


def validate_emergency_contact(contact: str) -> str:
    """Validate emergency contact number (strictly 10 digits, optional +91/0 prefix)."""
    if not contact or not str(contact).strip():
        return ""
    raw = str(contact).strip()
    if re.search(r"[A-Za-z]", raw) or not re.match(r"^[+\d\s()-]+$", raw):
        raise ValidationError(
            message="Emergency contact number must contain only 10 numeric digits.",
            field="emergencyContact",
        )
    digits = re.sub(r"\D", "", raw)
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    elif len(digits) == 11 and digits.startswith("0"):
        digits = digits[1:]
    if len(digits) != 10:
        raise ValidationError(
            message="Emergency contact number must be exactly 10 digits.",
            field="emergencyContact",
        )
    return raw if raw.startswith("+91") and len(re.sub(r"\D", "", raw)) == 12 else digits

