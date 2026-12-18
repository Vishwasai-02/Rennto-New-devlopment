"""Bridge to canonical BaseModel in apps.core.models."""
from apps.core.models import ActiveManager, BaseModel, DomainEventOutbox

__all__ = ["ActiveManager", "BaseModel", "DomainEventOutbox"]
