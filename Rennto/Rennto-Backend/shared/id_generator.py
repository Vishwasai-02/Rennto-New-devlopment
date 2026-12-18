"""Unique identifier generators for properties and platform codes."""
from __future__ import annotations

import random
import secrets
import string
from django.utils import timezone


_SHORT_ID_ALPHABET = string.ascii_uppercase + string.digits


def generate_short_id(prefix: str, total_length: int = 10) -> str:
    """Generate a fixed-length uppercase alphanumeric ID with a 3-char prefix (e.g. OWN7K2M9X4)."""
    clean_prefix = str(prefix or "").upper()[:total_length]
    suffix_len = max(1, total_length - len(clean_prefix))
    suffix = "".join(secrets.choice(_SHORT_ID_ALPHABET) for _ in range(suffix_len))
    return f"{clean_prefix}{suffix}"


def generate_owner_id() -> str:
    """Generate a 10-character unique Owner primary ID (OWN + 7 chars)."""
    return generate_short_id("OWN", 10)


def generate_tenant_id() -> str:
    """Generate a 10-character unique Tenant primary ID (TNT + 7 chars)."""
    return generate_short_id("TNT", 10)


def generate_user_id(role: str = "TENANT") -> str:
    """Generate a 15-character unique User primary ID (USROWN/USRTNT + 9 chars)."""
    clean_role = str(role or "").strip().upper()
    if clean_role == "OWNER":
        return generate_short_id("USROWN", 15)
    if clean_role == "TENANT":
        return generate_short_id("USRTNT", 15)
    return generate_short_id("USR", 15)


def extract_10_digit_phone(phone: str) -> str:
    """Extract exactly 10 digits from phone string."""
    digits = "".join(filter(str.isdigit, str(phone or "")))
    return digits[-10:] if len(digits) >= 10 else digits.zfill(10) if digits else ""


def get_property_type_letter(property_type: str = "", stay_type: str = "") -> str:
    """
    Return single letter code:
    Hostel -> 'H'
    Apartment -> 'A'
    Commercial -> 'C'
    PG -> 'P'
    Residential -> 'R'
    """
    combined = f"{property_type or ''} {stay_type or ''}".upper()
    if "HOSTEL" in combined:
        return "H"
    elif "APARTMENT" in combined or "APART" in combined:
        return "A"
    elif "COMMERCIAL" in combined:
        return "C"
    elif "PG" in combined:
        return "P"
    elif "RESIDENTIAL" in combined:
        return "R"
    elif combined.strip().startswith("H"):
        return "H"
    elif combined.strip().startswith("A"):
        return "A"
    elif combined.strip().startswith("C"):
        return "C"
    return "H"


def generate_property_code(
    owner_phone: str = "",
    property_type: str = "",
    stay_type: str = "",
    prefix: str = "PRP",
    sequence: int = 1,
    length: int = 6,
) -> str:
    """
    Generate unique, human-readable property code.
    Format when owner_phone is provided:
      PRP-<TYPE_LETTER>-<10-DIGIT-PHONE>-<2-DIGIT-SEQUENCE>
      e.g. PRP-H-9899001122-01 (Hostel)
           PRP-A-9899001122-01 (Apartment)
           PRP-C-9899001122-01 (Commercial)
    """
    phone_10 = extract_10_digit_phone(owner_phone)
    type_letter = get_property_type_letter(property_type, stay_type)
    if phone_10:
        return f"{prefix}-{type_letter}-{phone_10}-{sequence:02d}"
    year = timezone.now().year
    number = "".join(random.choices(string.digits, k=length))
    return f"{prefix}-{type_letter}-{year}-{number}"


def generate_unique_property_code(
    model_cls: type,
    owner_phone: str = "",
    property_type: str = "",
    stay_type: str = "",
    prefix: str = "PRP",
    max_retries: int = 20,
) -> str:
    """
    Generate unique property code related to owner phone number with collision retries.
    """
    phone_10 = extract_10_digit_phone(owner_phone)
    type_letter = get_property_type_letter(property_type, stay_type)
    if phone_10:
        base_count = model_cls.all_objects.filter(
            property_code__contains=phone_10
        ).count()
        start_seq = max(1, base_count + 1)
        for seq_offset in range(max_retries):
            code = generate_property_code(
                owner_phone=phone_10,
                property_type=property_type,
                stay_type=stay_type,
                prefix=prefix,
                sequence=start_seq + seq_offset,
            )
            if not model_cls.all_objects.filter(property_code=code).exists():
                return code
        rand_suffix = "".join(random.choices(string.digits, k=4))
        return f"{prefix}-{type_letter}-{phone_10}-{rand_suffix}"

    for _ in range(max_retries):
        code = generate_property_code(
            prefix=prefix,
            property_type=property_type,
            stay_type=stay_type,
        )
        if not model_cls.all_objects.filter(property_code=code).exists():
            return code
    year = timezone.now().year
    fallback_number = "".join(random.choices(string.digits, k=8))
    return f"{prefix}-{type_letter}-{year}-{fallback_number}"
