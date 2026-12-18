"""Role-Based Access Control (RBAC) permissions for Identity and authorization."""
from __future__ import annotations

from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView
from apps.identity.models import User


def _extract_token_role(request: Request) -> str:
    if hasattr(request, "auth") and request.auth:
        if hasattr(request.auth, "get"):
            return str(request.auth.get("role", "")).upper()
        if hasattr(request.auth, "payload"):
            return str(request.auth.payload.get("role", "")).upper()
    return ""


class IsOwner(BasePermission):
    """Allows access only to authenticated users with active OWNER role."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        if not (request.user and request.user.is_authenticated):
            return False
        token_role = _extract_token_role(request)
        if token_role == "TENANT":
            return False
        if token_role == "OWNER":
            return True
        if getattr(request.user, "role", "") == User.Role.OWNER:
            return True
        from apps.owners.repositories import OwnerRepository
        return OwnerRepository.get_by_user(request.user) is not None


class IsTenant(BasePermission):
    """Allows access only to authenticated users with active TENANT role."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        if not (request.user and request.user.is_authenticated):
            return False
        token_role = _extract_token_role(request)
        if token_role == "OWNER":
            return False
        if token_role == "TENANT":
            return True
        if getattr(request.user, "role", "") == User.Role.TENANT:
            return True
        from apps.tenants.repositories import TenantRepository
        return TenantRepository.get_by_user(request.user) is not None


class IsAdmin(BasePermission):
    """Allows access only to administrative staff or superusers."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_staff or getattr(request.user, "role", "") == User.Role.ADMIN)
        )

