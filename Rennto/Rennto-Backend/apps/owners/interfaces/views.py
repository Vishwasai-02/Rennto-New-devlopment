"""Owner interface views - delegating to canonical apps.api.owner.views."""
from apps.api.owner.views import (
    OwnerDataView,
    OwnerIDProofReviewView,
    OwnerJoiningRequestDetailView,
    OwnerJoiningRequestListView,
    OwnerMeView,
    OwnerProfileUpdateView,
    OwnerPropertiesView,
)

__all__ = [
    "OwnerMeView",
    "OwnerPropertiesView",
    "OwnerDataView",
    "OwnerProfileUpdateView",
    "OwnerJoiningRequestListView",
    "OwnerJoiningRequestDetailView",
    "OwnerIDProofReviewView",
]
