"""Interfaces layer for Owner aggregate."""
from apps.owners.interfaces.serializers import (
    OwnerProfileSerializer,
    UpdateOwnerProfileSerializer,
)

__all__ = ["OwnerProfileSerializer", "UpdateOwnerProfileSerializer"]
