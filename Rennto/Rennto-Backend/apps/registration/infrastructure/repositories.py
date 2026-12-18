"""Registration repositories for persistence operations."""
from apps.owners.repositories import OwnerRepository
from apps.tenants.repositories import TenantRepository

__all__ = ["OwnerRepository", "TenantRepository"]
