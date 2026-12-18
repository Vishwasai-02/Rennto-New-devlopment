"""Domain events emitted by Tenant aggregate."""
from __future__ import annotations

from dataclasses import asdict, dataclass
from typing import Any, Dict


@dataclass(frozen=True)
class TenantRegistered:
    """Emitted when a Tenant registers."""
    tenant_id: str
    mobile_number: str
    user_id: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class TenantVerified:
    """Emitted when a Tenant phone is verified."""
    tenant_id: str
    mobile_number: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class TenantJoiningRequestSubmitted:
    """Emitted when a Tenant submits a joining request."""
    request_id: str
    tenant_id: str
    property_id: str

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


__all__ = ["TenantRegistered", "TenantVerified", "TenantJoiningRequestSubmitted"]
