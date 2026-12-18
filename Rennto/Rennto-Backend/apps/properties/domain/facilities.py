"""Facility helpers and AC facility detection."""
from __future__ import annotations

import re
from typing import Any, List, Optional

AC_REGEX = re.compile(r"\b(ac|a/c|air\s*conditioner|air\s*conditioning)\b", re.IGNORECASE)


def is_ac_facility(name: str) -> bool:
    """Return True if facility name represents Air Conditioning."""
    if not isinstance(name, str):
        return False
    norm = name.strip().lower()
    return bool(AC_REGEX.search(norm))


def has_ac_facility(facilities: Optional[List[str]]) -> bool:
    """Check if AC is included in property facilities list."""
    if not facilities or not isinstance(facilities, list):
        return False
    return any(is_ac_facility(item) for item in facilities if isinstance(item, str))


def resolve_ac_extra_charge(facilities: Optional[List[str]], raw_charge: Any) -> float:
    """
    Dynamically resolve AC extra charge:
    - If AC facility is present, parses and returns the extra charge (>= 0.0).
    - If AC facility is absent, charge defaults to 0.00.
    """
    if not has_ac_facility(facilities):
        return 0.0
    if raw_charge in (None, "", False):
        return 0.0
    try:
        val = float(raw_charge)
        return max(0.0, round(val, 2))
    except (ValueError, TypeError):
        return 0.0
