"""Permissions for Property and Room access control."""
from rest_framework.permissions import BasePermission
from rest_framework.request import Request
from rest_framework.views import APIView


class IsPropertyOwner(BasePermission):
    """Enforce that only the property's owning user can access or manipulate the resource."""

    def has_object_permission(self, request: Request, view: APIView, obj) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False
        if getattr(request.user, "role", "") == "ADMIN":
            return True
        user_phone = getattr(request.user, "mobile", "")
        owner_phone = getattr(obj, "owner_id", None) or getattr(getattr(obj, "owner", None), "mobile_number", None)
        return bool(user_phone and owner_phone and str(user_phone) == str(owner_phone))


class CanManageProperty(BasePermission):
    """Permission ensuring only authenticated owners or admins can manage properties."""

    def has_permission(self, request: Request, view: APIView) -> bool:
        if not request.user or not request.user.is_authenticated:
            return False
        return getattr(request.user, "role", "") in ("OWNER", "ADMIN")

