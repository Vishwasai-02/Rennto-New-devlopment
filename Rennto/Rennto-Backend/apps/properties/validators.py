"""Validators for Property and Room attributes."""
from __future__ import annotations

from typing import Any, Dict
from shared.exceptions import ValidationError


def validate_property_code(code: str) -> str:
    """Validate property code format (e.g. PRP-YYYY-NNNNNN or PRP-XXXXXXXXXX)."""
    if not code or not str(code).strip():
        raise ValidationError(message="Property code cannot be empty.", field="propertyCode")
    clean = str(code).strip()
    if not clean.startswith("PRP"):
        raise ValidationError(message="Property code must start with 'PRP'.", field="propertyCode")
    return clean


def validate_rent_amount(amount: Any) -> float:
    """Validate numeric rent amount."""
    try:
        val = float(amount)
        if val < 0:
            raise ValueError()
        return val
    except (ValueError, TypeError):
        raise ValidationError(
            message="Rent amount must be a positive number.",
            field="basicRent",
        )


def validate_room_config(room_data: Dict[str, Any]) -> Dict[str, Any]:
    """Validate single room configuration dictionary."""
    if not isinstance(room_data, dict):
        raise ValidationError(message="Room configuration must be an object.")
    number = room_data.get("number") or room_data.get("roomNumber") or room_data.get("roomNo")
    if not number:
        raise ValidationError(message="Room number is required.", field="roomNumber")
    return room_data

