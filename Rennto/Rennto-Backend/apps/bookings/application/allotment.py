"""Application use cases for Bed and Room allotment."""
from __future__ import annotations

from typing import Any, Optional
from apps.tenants.models import Tenant, TenantJoiningRequest


def allot_room_and_bed_use_case(
    req: TenantJoiningRequest,
    floor: str = "",
    room_number: str = "",
    bed_number: str = "",
) -> None:
    """Helper use case to allocate floor, room, and bed for an approved joining request."""
    if floor:
        req.floor = floor
    if room_number:
        req.room_number = room_number
    if bed_number:
        req.bed_number = bed_number


__all__ = ["allot_room_and_bed_use_case"]
