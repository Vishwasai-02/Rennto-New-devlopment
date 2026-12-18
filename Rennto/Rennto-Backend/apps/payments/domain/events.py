"""Domain events for Payments bounded context."""
from __future__ import annotations

from dataclasses import asdict, dataclass
from decimal import Decimal
from typing import Any, Dict


@dataclass(frozen=True)
class PaymentCompleted:
    """Emitted when a tenant payment transaction succeeds."""
    transaction_id: str
    tenant_id: str
    property_id: str
    amount: Decimal

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass(frozen=True)
class PaymentRefunded:
    """Emitted when a refund transaction is recorded."""
    transaction_id: str
    original_transaction_id: str
    tenant_id: str
    amount: Decimal

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


__all__ = ["PaymentCompleted", "PaymentRefunded"]
