"""Tenant models delegate to infrastructure.models for Django discovery."""
from apps.tenants.infrastructure.models import (
    Tenant,
    TenantIssue,
    TenantJoiningRequest,
    TenantScheduledVisit,
    TenantStayRequest,
)

__all__ = [
    "Tenant",
    "TenantIssue",
    "TenantJoiningRequest",
    "TenantScheduledVisit",
    "TenantStayRequest",
]

