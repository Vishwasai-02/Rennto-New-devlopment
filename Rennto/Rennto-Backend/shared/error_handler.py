"""Custom DRF exception handler returning spec-compliant error payloads."""
from __future__ import annotations

import logging
from typing import Any, Dict, List
from django.core.exceptions import PermissionDenied as DjangoPermissionDenied
from django.http import Http404
from rest_framework import exceptions as drf_exceptions
from rest_framework.response import Response
from rest_framework.views import exception_handler

from shared.exceptions import RenntoException
from shared.response import error_response
from shared.utils import to_camel_case

logger = logging.getLogger(__name__)


def _extract_details(detail: Any, parent_key: str = "") -> List[Dict[str, Any]]:
    """Recursively flatten DRF error details into a structured list of { field, message }."""
    if isinstance(detail, dict):
        result = []
        for key, val in detail.items():
            field_name = to_camel_case(f"{parent_key}.{key}" if parent_key else str(key))
            result.extend(_extract_details(val, field_name))
        return result
    if isinstance(detail, list):
        items = []
        for item in detail:
            if isinstance(item, (dict, list)):
                items.extend(_extract_details(item, parent_key))
            else:
                items.append({"field": parent_key or "general", "message": str(item)})
        return items
    return [{"field": parent_key or "general", "message": str(detail)}]


def rennto_exception_handler(exc: Exception, context: Dict[str, Any]) -> Response:
    """
    Global exception handler adhering strictly to Rennto API specification:
    { "success": false, "error": { "code": "...", "message": "...", "details": [] }, "meta": { "requestId": "..." } }
    """
    request = context.get("request")
    request_id = getattr(request, "request_id", "req_unknown")
    meta = {"requestId": request_id}

    if isinstance(exc, RenntoException):
        return error_response(
            code=exc.code,
            message=exc.message,
            details=exc.details,
            meta=meta,
            status_code=exc.status_code,
        )

    # Let standard DRF exception handler produce a response if it's a known DRF/Django exception
    response = exception_handler(exc, context)

    error_map = {
        drf_exceptions.ValidationError: ("VALIDATION_ERROR", 400),
        drf_exceptions.NotAuthenticated: ("AUTHENTICATION_ERROR", 401),
        drf_exceptions.AuthenticationFailed: ("AUTHENTICATION_ERROR", 401),
        drf_exceptions.PermissionDenied: ("AUTHORIZATION_ERROR", 403),
        DjangoPermissionDenied: ("AUTHORIZATION_ERROR", 403),
        drf_exceptions.NotFound: ("RESOURCE_NOT_FOUND", 404),
        Http404: ("RESOURCE_NOT_FOUND", 404),
        drf_exceptions.MethodNotAllowed: ("BUSINESS_RULE_VIOLATION", 405),
        drf_exceptions.Throttled: ("RATE_LIMIT_ERROR", 429),
    }

    matched_type = next((t for t in error_map if isinstance(exc, t)), None)
    if matched_type:
        code, default_status = error_map[matched_type]
        status_code = response.status_code if response is not None else default_status
        details = _extract_details(response.data) if response is not None else [{"message": str(exc)}]
        message = (
            "Input validation failed." if code == "VALIDATION_ERROR"
            else str(exc) if str(exc) else "An error occurred."
        )
        return error_response(
            code=code,
            message=message,
            details=details,
            meta=meta,
            status_code=status_code,
        )

    logger.exception("Unhandled server exception: %s", exc)
    return error_response(
        code="INTERNAL_SERVER_ERROR",
        message="An unexpected internal server error occurred.",
        details=[],
        meta=meta,
        status_code=500,
    )
