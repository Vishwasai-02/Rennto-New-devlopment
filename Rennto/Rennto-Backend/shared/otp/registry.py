"""Registry dictionary for dynamic OTP provider resolution based on environment configuration."""
from __future__ import annotations

from typing import Dict, Type
from django.conf import settings
from shared.exceptions import InternalServerError
from shared.otp.base import OtpProvider
from shared.otp.demo import DemoOtpProvider
from shared.otp.twofactor import TwoFactorOtpProvider

# Dictionary mapping for OTP provider strategies
OTP_PROVIDER_REGISTRY: Dict[str, Type[OtpProvider]] = {
    "demo": DemoOtpProvider,
    "2factor": TwoFactorOtpProvider,
    "twofactor": TwoFactorOtpProvider,
    "live": TwoFactorOtpProvider,
}


def register_otp_provider(name: str, provider_cls: Type[OtpProvider]) -> None:
    """Register custom OTP provider dynamically."""
    OTP_PROVIDER_REGISTRY[name.lower()] = provider_cls


def get_otp_provider() -> OtpProvider:
    """
    Resolve and instantiate configured OTP provider without if-else chain.
    Reads OTP_PROVIDER setting (default 'demo').
    """
    provider_key = getattr(settings, "OTP_PROVIDER", "demo").lower()
    provider_cls = OTP_PROVIDER_REGISTRY.get(provider_key)
    if not provider_cls:
        raise InternalServerError(
            message=f"Configured OTP provider '{provider_key}' is not registered."
        )
    return provider_cls()
