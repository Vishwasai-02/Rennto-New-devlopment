"""Core cross-domain input validators and sanitizers."""
from __future__ import annotations

import re
from shared.exceptions import ValidationError


def validate_mobile_format(mobile: str) -> str:
    """Validate and normalize 10-digit Indian mobile number."""
    digits = re.sub(r"\D", "", mobile or "")
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    if len(digits) != 10:
        raise ValidationError(
            message="Mobile number must contain exactly 10 digits."
        )
    return f"+91{digits}"


def validate_uuid_format(value: str, field_name: str = "ID") -> str:
    """Validate standard UUIDv4 format."""
    import uuid
    try:
        uuid_obj = uuid.UUID(str(value))
        return str(uuid_obj)
    except (ValueError, TypeError, AttributeError):
        raise ValidationError(
            message=f"Invalid {field_name} format. Expected standard UUID."
        )

