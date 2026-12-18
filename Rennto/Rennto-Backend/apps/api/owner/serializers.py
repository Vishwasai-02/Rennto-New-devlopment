"""Owner API serializers."""
from apps.owners.serializers import (
    OwnerDataSerializer,
    OwnerProfileResponseSerializer,
    OwnerProfileSerializer,
    OwnerPropertySummarySerializer,
    UpdateOwnerProfileSerializer,
)
from apps.tenants.serializers import (
    ReviewTenantIDProofSerializer,
    TenantIssueSerializer,
    TenantJoiningRequestSerializer,
    UpdateJoiningRequestStatusSerializer,
    UpdateTenantIssueStatusSerializer,
)

__all__ = [
    "OwnerProfileSerializer",
    "OwnerProfileResponseSerializer",
    "UpdateOwnerProfileSerializer",
    "OwnerPropertySummarySerializer",
    "OwnerDataSerializer",
    "TenantJoiningRequestSerializer",
    "UpdateJoiningRequestStatusSerializer",
    "ReviewTenantIDProofSerializer",
    "TenantIssueSerializer",
    "UpdateTenantIssueStatusSerializer",
]
