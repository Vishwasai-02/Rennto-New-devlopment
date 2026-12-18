"""Abstract base class for OTP providers."""
from __future__ import annotations

from abc import ABC, abstractmethod


class OtpProvider(ABC):
    """Abstract interface defining OTP generation and delivery contracts."""

    @abstractmethod
    def send_otp(self, mobile: str, otp: str, purpose: str) -> bool:
        """Deliver OTP to recipient via SMS/gateway."""
        pass

    @abstractmethod
    def generate_otp(self) -> str:
        """Generate an OTP code."""
        pass
