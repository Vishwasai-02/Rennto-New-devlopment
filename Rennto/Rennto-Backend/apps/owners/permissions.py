"""Permissions for Owner operations and profile access."""
from __future__ import annotations

from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView
from apps.identity.permissions import IsOwner


class IsOwnerProfileOwner(BasePermission):
    """Ensure authenticated owner is accessing their own profile."""

    def has_object_permission(self, request: Request, view: APIView, obj: object) -> bool:
        if not (request.user and request.user.is_authenticated):
            return False
        owner_user = getattr(obj, "user", None)
        return bool(owner_user and owner_user.id == request.user.id)

