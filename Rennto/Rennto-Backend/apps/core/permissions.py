"""Permissions for Core administration and maintenance endpoints."""
from __future__ import annotations

from rest_framework.permissions import BasePermission
from rest_framework.request import Request


class IsSystemAdmin(BasePermission):
    """Allows access only to authenticated superusers or staff members."""

    def has_permission(self, request: Request, view: object) -> bool:
        return bool(
            request.user
            and request.user.is_authenticated
            and (request.user.is_staff or request.user.is_superuser)
        )

