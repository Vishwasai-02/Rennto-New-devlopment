"""Permission classes for Tenant domain."""
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView


class IsTenantProfileOwner(BasePermission):
    """Allows access only to the tenant who owns the profile."""

    def has_object_permission(self, request: Request, view: APIView, obj) -> bool:
        return bool(request.user and request.user.is_authenticated and obj.user_id == request.user.id)

