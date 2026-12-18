"""Request ID middleware for end-to-end request tracing and correlation."""
from __future__ import annotations

import uuid
from typing import Callable
from django.http import HttpRequest, HttpResponse

REQUEST_ID_HEADER = "HTTP_X_REQUEST_ID"
RESPONSE_HEADER = "X-Request-ID"


class RequestIdMiddleware:
    """Attaches a unique requestId to every incoming request and outgoing response."""

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        incoming_id = request.META.get(REQUEST_ID_HEADER)
        request_id = incoming_id if incoming_id else f"req_{uuid.uuid4().hex[:12]}"
        request.request_id = request_id

        response = self.get_response(request)
        response[RESPONSE_HEADER] = request_id
        return response
