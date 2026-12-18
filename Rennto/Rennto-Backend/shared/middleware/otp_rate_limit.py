"""OTP per-IP rate limiting middleware to prevent SMS spam and cost abuse."""
from __future__ import annotations

import json
from typing import Callable

from django.conf import settings
from django.core.cache import cache
from django.http import HttpRequest, HttpResponse

# Max OTP send requests per IP per rolling window
OTP_IP_MAX_REQUESTS = int(getattr(settings, "OTP_IP_MAX_REQUESTS", 10))
OTP_IP_WINDOW_SECONDS = int(getattr(settings, "OTP_IP_WINDOW_SECONDS", 600))  # 10-min window

# Endpoints that trigger OTP sending (match path prefix across all mounted API prefixes)
OTP_SEND_PATHS = (
    "/auth/otp/send",
    "/api/auth/otp/send",
    "/api/v1/auth/otp/send",
    "/api/v1/api/auth/otp/send",
    "/auth/request-otp",
    "/api/auth/request-otp",
    "/api/v1/auth/request-otp",
    "/api/v1/api/auth/request-otp",
)


def _get_client_ip(request: HttpRequest) -> str:
    """Return client IP without blindly trusting spoofable X-Forwarded-For headers."""
    if getattr(settings, "TRUST_PROXY_HEADERS", not settings.DEBUG):
        real_ip = request.META.get("HTTP_X_REAL_IP", "").strip()
        if real_ip:
            return real_ip
        forwarded = request.META.get("HTTP_X_FORWARDED_FOR", "")
        if forwarded:
            # Rightmost entry is appended by the immediate trusted reverse proxy
            return forwarded.split(",")[-1].strip()
    return request.META.get("REMOTE_ADDR", "unknown")


class OtpIpRateLimitMiddleware:
    """
    Atomic IP-level rate limiter for OTP send endpoints.
    Blocks abusive IPs trying to spam OTP requests across different phone numbers.
    """

    def __init__(self, get_response: Callable[[HttpRequest], HttpResponse]) -> None:
        self.get_response = get_response

    def __call__(self, request: HttpRequest) -> HttpResponse:
        if request.method == "POST" and any(
            request.path.startswith(path) for path in OTP_SEND_PATHS
        ):
            ip = _get_client_ip(request)
            cache_key = f"otp_ip_rl:{ip}"

            # Atomically initialize and increment counter
            cache.add(cache_key, 0, timeout=OTP_IP_WINDOW_SECONDS)
            try:
                count = cache.incr(cache_key)
            except ValueError:
                cache.set(cache_key, 1, timeout=OTP_IP_WINDOW_SECONDS)
                count = 1

            if count > OTP_IP_MAX_REQUESTS:
                return HttpResponse(
                    content=json.dumps(
                        {
                            "success": False,
                            "error": {
                                "code": "RATE_LIMIT_ERROR",
                                "message": (
                                    f"Too many OTP requests from this IP. "
                                    f"Try again in {OTP_IP_WINDOW_SECONDS} seconds."
                                ),
                            },
                        }
                    ),
                    content_type="application/json",
                    status=429,
                )

        return self.get_response(request)
