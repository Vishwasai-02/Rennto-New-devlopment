"""Real live SMS OTP provider using 2Factor.in gateway."""
from __future__ import annotations

import logging
import os
import re
import secrets
import requests
from django.conf import settings
from shared.otp.base import OtpProvider

logger = logging.getLogger(__name__)


class TwoFactorOtpProvider(OtpProvider):
    """
    Live SMS OTP provider using 2Factor.in API.
    Sends real SMS with generated 4-digit OTP to user's mobile number.
    """

    def __init__(self, api_key: str | None = None) -> None:
        self.api_key = (
            api_key
            or getattr(settings, "TWOFACTOR_API_KEY", "")
            or os.getenv("TWOFACTOR_API_KEY", "")
        ).strip()

    def generate_otp(self) -> str:
        """Generate cryptographically secure 4-digit numeric OTP."""
        return f"{secrets.randbelow(9000) + 1000}"

    def send_otp(self, mobile: str, otp: str, purpose: str) -> bool:
        """
        Deliver live OTP SMS via 2Factor.in API.
        Format: https://2factor.in/API/V1/{api_key}/SMS/{phone_number}/{otp_code}
        """
        if not self.api_key:
            print("[2Factor SMS] Error: TWOFACTOR_API_KEY is not configured in .env / settings.")
            logger.error("[2Factor SMS] TWOFACTOR_API_KEY is missing or empty.")
            return False
        # Clean phone to 10 digits or 91XXXXXXXXXX
        digits_only = re.sub(r"\D", "", mobile)
        if len(digits_only) == 10:
            target_phone = f"91{digits_only}"
        elif len(digits_only) == 12 and digits_only.startswith("91"):
            target_phone = digits_only
        else:
            target_phone = digits_only

        url = f"https://2factor.in/API/V1/{self.api_key}/SMS/{target_phone}/{otp}"
        print(f"\n=======================================================")
        print(f"[2Factor SMS] Dispatching live OTP {otp} to {target_phone} ({purpose})...")

        try:
            response = requests.get(url, timeout=10)
            data = response.json() if response.status_code == 200 else {}
            if data.get("Status") == "Success":
                print(f"[2Factor SMS] Delivered successfully! Session ID: {data.get('Details')}")
                print(f"[2Factor SMS] Live OTP Code: {otp}")
                print(f"=======================================================\n")
                logger.info("[2Factor SMS] Delivered successfully to %s. Session: %s", target_phone, data.get("Details"))
                return True
            else:
                print(f"[2Factor SMS] Gateway response error: {response.text}")
                print(f"=======================================================\n")
                logger.error("[2Factor SMS] Gateway response error: %s", response.text)
                return False
        except Exception as exc:
            print(f"[2Factor SMS] Exception connecting to 2Factor: {exc}")
            print(f"=======================================================\n")
            logger.error("[2Factor SMS] Exception connecting to 2Factor.in: %s", exc)
            return False
