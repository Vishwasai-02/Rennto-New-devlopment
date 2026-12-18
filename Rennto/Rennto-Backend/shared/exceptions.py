"""Standard domain and application exceptions with HTTP status codes and spec-compliant error codes."""
from __future__ import annotations

from typing import Any, List, Optional


class RenntoException(Exception):
    """Base exception class for all Rennto platform errors."""

    default_code: str = "INTERNAL_SERVER_ERROR"
    default_message: str = "An unexpected error occurred."
    status_code: int = 500

    def __init__(
        self,
        message: Optional[str] = None,
        code: Optional[str] = None,
        details: Optional[List[Any]] = None,
        status_code: Optional[int] = None,
        **kwargs: Any,
    ) -> None:
        self.message = message or self.default_message
        self.code = code or self.default_code
        self.details = details or []
        self.status_code = status_code or self.status_code
        for k, v in kwargs.items():
            setattr(self, k, v)
        super().__init__(self.message)


class AuthenticationError(RenntoException):
    """Raised when authentication credentials are missing or invalid."""
    default_code = "AUTHENTICATION_ERROR"
    default_message = "Authentication credentials were not provided or are invalid."
    status_code = 401


class AuthorizationError(RenntoException):
    """Raised when the authenticated user lacks permission for the resource."""
    default_code = "AUTHORIZATION_ERROR"
    default_message = "You do not have permission to perform this action."
    status_code = 403


class ValidationError(RenntoException):
    """Raised when client input fails validation rules."""
    default_code = "VALIDATION_ERROR"
    default_message = "Input validation failed."
    status_code = 400

    def __init__(
        self,
        message: Optional[str] = None,
        code: Optional[str] = None,
        details: Optional[List[Any]] = None,
        status_code: Optional[int] = None,
        field: Optional[str] = None,
        **kwargs: Any,
    ) -> None:
        self.field = field
        if field and not details:
            details = [{"field": field, "message": message or self.default_message}]
        super().__init__(
            message=message,
            code=code,
            details=details,
            status_code=status_code,
            field=field,
            **kwargs,
        )


class ResourceNotFoundError(RenntoException):
    """Raised when a requested resource does not exist."""
    default_code = "RESOURCE_NOT_FOUND"
    default_message = "The requested resource was not found."
    status_code = 404


class ResourceConflictError(RenntoException):
    """Raised when a unique constraint or resource collision happens."""
    default_code = "RESOURCE_CONFLICT"
    default_message = "The resource already exists or conflicts with another record."
    status_code = 409


class BusinessRuleViolationError(RenntoException):
    """Raised when an operation violates a business invariant."""
    default_code = "BUSINESS_RULE_VIOLATION"
    default_message = "Operation violates a business rule."
    status_code = 422


class ExternalServiceError(RenntoException):
    """Raised when an external provider (SMS, payment, etc.) fails."""
    default_code = "EXTERNAL_SERVICE_ERROR"
    default_message = "An external service error occurred."
    status_code = 502


class RateLimitError(RenntoException):
    """Raised when an action exceeds configured rate limits."""
    default_code = "RATE_LIMIT_ERROR"
    default_message = "Too many requests. Please try again later."
    status_code = 429


class InternalServerError(RenntoException):
    """Raised for unexpected server errors."""
    default_code = "INTERNAL_SERVER_ERROR"
    default_message = "An internal server error occurred."
    status_code = 500
