"""Owner serializers delegate to interfaces.serializers."""
from apps.owners.interfaces.serializers import (
    OwnerProfileSerializer,
    UpdateOwnerProfileSerializer,
)

__all__ = ["OwnerProfileSerializer", "UpdateOwnerProfileSerializer"]
