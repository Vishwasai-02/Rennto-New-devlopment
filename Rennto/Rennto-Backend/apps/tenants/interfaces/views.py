"""Tenant interface views - delegating to canonical apps.api.tenant.views."""
from apps.api.tenant.views import (
    TenantIDProofUploadView,
    TenantJoiningRequestView,
    TenantJoiningRequestWithdrawView,
    TenantMeView,
    TenantMoveInPaymentView,
)

__all__ = [
    "TenantMeView",
    "TenantJoiningRequestView",
    "TenantJoiningRequestWithdrawView",
    "TenantIDProofUploadView",
    "TenantMoveInPaymentView",
]
