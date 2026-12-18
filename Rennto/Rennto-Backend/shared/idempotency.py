"""Idempotency utilities to prevent duplicate operations via Idempotency-Key header."""
from __future__ import annotations

import functools
import hashlib
from typing import Any, Callable
from django.core.cache import cache
from rest_framework.response import Response

IDEMPOTENCY_HEADER = "HTTP_IDEMPOTENCY_KEY"
IDEMPOTENCY_CACHE_PREFIX = "idempotency"
IDEMPOTENCY_TIMEOUT_SECONDS = 3600  # 1 hour


def get_idempotency_key(request: Any) -> str | None:
    """Extract Idempotency-Key from incoming request headers."""
    return request.META.get(IDEMPOTENCY_HEADER) or request.headers.get("Idempotency-Key")


def handle_idempotency(
    request: Any,
    operation_fn: Callable[[], Response],
    timeout: int = IDEMPOTENCY_TIMEOUT_SECONDS,
) -> Response:
    """
    Execute operation with idempotency protection.
    If Idempotency-Key is present:
      - Return cached response on retry.
      - Otherwise, execute operation and cache success response.
    """
    key = get_idempotency_key(request)
    if not key:
        return operation_fn()

    user_identifier = (
        str(request.user.id)
        if getattr(request, "user", None) and request.user.is_authenticated
        else request.data.get("mobile", "anon")
    )
    cache_key = f"{IDEMPOTENCY_CACHE_PREFIX}:{user_identifier}:{key}"
    cached_payload = cache.get(cache_key)

    if cached_payload is not None:
        return Response(
            data=cached_payload["data"],
            status=cached_payload["status"],
            headers={"X-Idempotent-Replay": "true"},
        )

    response = operation_fn()
    # Cache only successful 2xx responses
    if 200 <= response.status_code < 300:
        cache.set(
            cache_key,
            {"data": response.data, "status": response.status_code},
            timeout=timeout,
        )

    return response
