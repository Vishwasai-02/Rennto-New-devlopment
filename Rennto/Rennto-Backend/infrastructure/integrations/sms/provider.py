"""SMS provider abstraction interface and demo implementation (Anti-Corruption Layer)."""
from __future__ import annotations

import logging
from abc import ABC, abstractmethod
from typing import Dict, Type
from django.conf import settings
from shared.exceptions import InternalServerError

logger = logging.getLogger(__name__)


class SmsProvider(ABC):
    """Abstract SMS gateway interface."""

    @abstractmethod
    def send_sms(self, to_number: str, message: str) -> bool:
        """Send transactional SMS message to destination phone number."""
        pass


class DemoSmsProvider(SmsProvider):
    """Demo SMS provider that writes messages to logs."""

    def send_sms(self, to_number: str, message: str) -> bool:
        logger.info("[DEMO SMS] To: %s | Message: %s", to_number, message)
        return True


SMS_PROVIDERS: Dict[str, Type[SmsProvider]] = {
    "demo": DemoSmsProvider,
}


def get_sms_provider() -> SmsProvider:
    """Resolve configured SMS provider via dictionary mapping."""
    provider_key = getattr(settings, "SMS_PROVIDER", "demo").lower()
    provider_cls = SMS_PROVIDERS.get(provider_key)
    if not provider_cls:
        raise InternalServerError(
            message=f"SMS provider '{provider_key}' is not configured."
        )
    return provider_cls()
