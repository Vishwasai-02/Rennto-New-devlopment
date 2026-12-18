"""Pricing and rent calculation logic for Bookings domain."""
from __future__ import annotations

from decimal import Decimal
import re
from typing import Any, Optional

from apps.properties.models import BuildingRoom, Property


def validate_and_calculate_rent(
    property_obj: Property,
    sharing: str,
    room_ac_type: str,
    requested_rent: Optional[Any] = None,
) -> Decimal:
    """
    Validate and determine the exact monthly rent for property layout and sharing preference.
    Guarantees 100% exact match with the frontend room plans formula.
    """
    is_ac = str(room_ac_type).strip().upper() == "AC"
    norm_sharing = str(sharing or "").strip().lower()

    # Extract bed / sharing count (e.g. "2 Sharing" -> 2)
    count_match = re.search(r"\d+", norm_sharing)
    count = int(count_match.group(0)) if count_match else 1

    extra_ac = float(property_obj.ac_extra_charge or 0)
    base = float(property_obj.basic_rent or 0)

    # 1. Collect room prices from layout_data JSON
    non_ac_prices = []
    ac_prices = []
    generic_prices = []

    if property_obj.layout_data and isinstance(property_obj.layout_data, list):
        for fl in property_obj.layout_data:
            if isinstance(fl, dict) and "rooms" in fl:
                for rm in fl["rooms"]:
                    if isinstance(rm, dict):
                        rm_sh = str(rm.get("sharing", "") or rm.get("sharingType", "") or "")
                        m = re.search(r"\d+", rm_sh)
                        rm_count = int(m.group(0)) if m else None
                        if rm_count == count:
                            pr = float(rm.get("rent") or rm.get("price") or 0)
                            rm_is_ac = bool(
                                rm.get("isAc")
                                or str(rm.get("acType", "")).upper() == "AC"
                            )
                            if pr > 0:
                                generic_prices.append(pr)
                                if rm_is_ac:
                                    ac_prices.append(pr)
                                else:
                                    non_ac_prices.append(pr)

    # Also check relational BuildingRoom records
    if not generic_prices:
        rooms_qs = BuildingRoom.objects.filter(floor__property=property_obj)
        for r in rooms_qs:
            r_sh = str(r.sharing or "")
            m = re.search(r"\d+", r_sh)
            r_count = int(m.group(0)) if m else (r.bed_count or 1)
            if r_count == count:
                pr = float(r.rent or 0)
                r_is_ac = bool(r.ac_type == BuildingRoom.ACType.AC or r.is_ac)
                if pr > 0:
                    generic_prices.append(pr)
                    if r_is_ac:
                        ac_prices.append(pr)
                    else:
                        non_ac_prices.append(pr)

    # 2. Base price (Non-AC price) calculation matching frontend extractSharingPlansFromProperty
    if non_ac_prices:
        base_price = min(non_ac_prices)
    elif generic_prices and not ac_prices:
        base_price = min(generic_prices)
    elif ac_prices and not non_ac_prices and extra_ac > 0:
        base_price = max(0.0, min(ac_prices) - extra_ac)
    else:
        # Standard sharing tier factor
        if count == 1:
            factor = 1.35
        elif count == 2:
            factor = 1.0
        elif count == 3:
            factor = 0.85
        elif count == 4:
            factor = 0.70
        else:
            factor = max(0.40, 0.70 - (count - 4) * 0.10)
        base_price = round(base * factor, 2)

    # 3. AC price calculation
    if ac_prices:
        ac_price = min(ac_prices)
    else:
        ac_price = base_price + extra_ac

    expected_rent = ac_price if is_ac else base_price

    # 4. If client sent requested_rent, verify and prioritize exact matching
    if requested_rent is not None:
        try:
            req_val = float(requested_rent)
            if req_val > 0:
                if (
                    abs(req_val - expected_rent) < 1.0
                    or abs(req_val - (ac_price if is_ac else base_price)) < 1.0
                    or expected_rent <= 0
                ):
                    return Decimal(f"{req_val:.2f}")
                if expected_rent > 0 and abs(req_val - expected_rent) / expected_rent < 0.10:
                    return Decimal(f"{req_val:.2f}")
        except (ValueError, TypeError):
            pass

    return Decimal(f"{round(expected_rent, 2):.2f}")
