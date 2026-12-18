"""Infrastructure layer for Owner aggregate."""
from apps.owners.infrastructure.models import Owner
from apps.owners.infrastructure.repositories import OwnerRepository

__all__ = ["Owner", "OwnerRepository"]
