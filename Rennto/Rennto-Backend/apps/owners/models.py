"""Owner models delegate to infrastructure.models for Django discovery."""
from apps.owners.infrastructure.models import Owner, OwnerExpense

__all__ = ["Owner", "OwnerExpense"]
