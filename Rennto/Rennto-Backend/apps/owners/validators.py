"""Input validation for Owner KYC, profile details, and emergency contacts."""
from __future__ import annotations

import re
from shared.exceptions import ValidationError


def validate_owner_mobile(mobile: str) -> str:
    """Validate 10-digit Indian mobile number."""
    digits = re.sub(r"\D", "", mobile or "")
    if len(digits) == 12 and digits.startswith("91"):
        digits = digits[2:]
    if len(digits) != 10:
        raise ValidationError(message="Owner mobile number must be exactly 10 digits.")
    return f"+91{digits}"


def validate_id_proof(id_type: str, id_number: str) -> None:
    """Validate format of common Indian identification documents."""
    cleaned_type = (id_type or "").strip().lower()
    cleaned_num = (id_number or "").strip()

    if not cleaned_type:
        return

    if "aadhaar" in cleaned_type:
        digits = re.sub(r"\D", "", cleaned_num)
        if len(digits) != 12:
            raise ValidationError(message="Aadhaar number must contain 12 digits.")
    elif "pan" in cleaned_type:
        if not re.match(r"^[A-Z]{5}[0-9]{4}[A-Z]$", cleaned_num.upper()):
            raise ValidationError(message="Invalid PAN format (expected e.g. ABCDE1234F).")

