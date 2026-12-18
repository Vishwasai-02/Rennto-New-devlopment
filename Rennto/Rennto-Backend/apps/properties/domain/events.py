"""Domain events emitted by Property aggregate."""
from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any, Dict


@dataclass(frozen=True)
class PropertyCreated:
    """Emitted when a new Property is created by an owner."""
    property_id: str
    property_code: str
    owner_mobile: str
    name: str
    property_type: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class PropertyUpdated:
    """Emitted when a Property details are updated."""
    property_id: str
    property_code: str
    owner_mobile: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class PropertyDeleted:
    """Emitted when a Draft Property is deleted."""
    property_id: str
    property_code: str
    owner_mobile: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)
