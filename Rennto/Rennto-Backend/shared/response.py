"""Standard response formatting utilities matching Rennto API specifications."""
from __future__ import annotations

from typing import Any, Dict, List, Optional
from rest_framework.response import Response
from shared.utils import to_camel_case_dict


def standard_response(
    data: Optional[Any] = None,
    meta: Optional[Dict[str, Any]] = None,
    status_code: int = 200,
    headers: Optional[Dict[str, str]] = None,
) -> Response:
    """Return standard success response: { success: true, data: ..., meta: { requestId } }"""
    payload = {
        "success": True,
        "data": data if data is not None else {},
        "meta": meta or {},
    }
    return Response(to_camel_case_dict(payload), status=status_code, headers=headers)


def paginated_response(
    data: List[Any],
    page: int,
    size: int,
    total_elements: int,
    total_pages: int,
    meta: Optional[Dict[str, Any]] = None,
    status_code: int = 200,
) -> Response:
    """Return standard paginated response: { success: true, data: [...], pagination: { page, size, totalElements, totalPages }, meta: ... }"""
    payload = {
        "success": True,
        "data": data,
        "pagination": {
            "page": page,
            "size": size,
            "totalElements": total_elements,
            "totalPages": total_pages,
        },
        "meta": meta or {},
    }
    return Response(to_camel_case_dict(payload), status=status_code)


def error_response(
    code: str,
    message: str,
    details: Optional[List[Any]] = None,
    meta: Optional[Dict[str, Any]] = None,
    status_code: int = 400,
) -> Response:
    """Return standard error response: { success: false, error: { code, message, details }, meta: ... }"""
    payload = {
        "success": False,
        "error": {
            "code": code,
            "message": message,
            "details": details or [],
        },
        "meta": meta or {},
    }
    return Response(to_camel_case_dict(payload), status=status_code)
