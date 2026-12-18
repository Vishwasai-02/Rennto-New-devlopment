"""Owner domain events delegate to domain.events."""
from apps.owners.domain.events import OwnerRegistered, OwnerVerified

__all__ = ["OwnerRegistered", "OwnerVerified"]
