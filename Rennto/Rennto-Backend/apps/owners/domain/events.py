"""Domain events emitted by Owner aggregate."""
from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any, Dict


@dataclass(frozen=True)
class OwnerRegistered:
    """Emitted when an Owner is registered."""
    owner_id: str
    mobile_number: str
    user_id: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class OwnerVerified:
    """Emitted when an Owner is verified."""
    owner_id: str
    mobile_number: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)
