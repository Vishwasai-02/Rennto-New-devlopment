"""Cashfree PG API v2023-08-01 client and webhook signature verifier."""
from __future__ import annotations

import base64
import hashlib
import hmac
import logging
from decimal import Decimal
from typing import Any, Dict, List, Optional

import requests
from django.conf import settings

from shared.exceptions import ValidationError

logger = logging.getLogger(__name__)


class CashfreeClient:
    """HTTP client for Cashfree Payment Gateway (API version 2023-08-01)."""

    def __init__(
        self,
        app_id: Optional[str] = None,
        secret_key: Optional[str] = None,
        api_version: Optional[str] = None,
        base_url: Optional[str] = None,
        timeout: int = 15,
    ) -> None:
        self.app_id = app_id or getattr(settings, "CASHFREE_APP_ID", "")
        self.secret_key = secret_key or getattr(settings, "CASHFREE_SECRET_KEY", "")
        self.api_version = api_version or getattr(settings, "CASHFREE_API_VERSION", "2023-08-01")
        self.base_url = (base_url or getattr(settings, "CASHFREE_BASE_URL", "https://sandbox.cashfree.com/pg")).rstrip("/")
        self.timeout = timeout

    def _headers(self, idempotency_key: Optional[str] = None) -> Dict[str, str]:
        if not self.app_id or not self.secret_key:
            raise ValidationError("Cashfree credentials are not configured.")
        headers = {
            "x-api-version": self.api_version,
            "x-client-id": self.app_id,
            "x-client-secret": self.secret_key,
            "Content-Type": "application/json",
            "Accept": "application/json",
        }
        if idempotency_key:
            headers["x-idempotency-key"] = idempotency_key
        return headers

    def create_order(
        self,
        *,
        order_id: str,
        amount: Decimal,
        currency: str = "INR",
        customer_id: str,
        customer_name: str,
        customer_phone: str,
        customer_email: str = "",
        return_url: str = "",
        notify_url: str = "",
        order_note: str = "",
        idempotency_key: Optional[str] = None,
    ) -> Dict[str, Any]:
        """Create a Cashfree PG order and return payment_session_id & order details."""
        clean_phone = "".join(filter(str.isdigit, str(customer_phone or "")))[-10:] or "9999999999"
        payload: Dict[str, Any] = {
            "order_id": order_id,
            "order_amount": float(Decimal(str(amount)).quantize(Decimal("0.01"))),
            "order_currency": currency or "INR",
            "customer_details": {
                "customer_id": str(customer_id)[:50],
                "customer_name": (customer_name or "Rennto Tenant")[:100],
                "customer_phone": clean_phone,
                "customer_email": customer_email or f"tenant_{clean_phone}@rennto.app",
            },
        }
        order_meta: Dict[str, str] = {}
        if return_url:
            order_meta["return_url"] = return_url
        if notify_url:
            order_meta["notify_url"] = notify_url
        if order_meta:
            payload["order_meta"] = order_meta
        if order_note:
            payload["order_note"] = order_note[:250]

        url = f"{self.base_url}/orders"
        resp = requests.post(
            url,
            json=payload,
            headers=self._headers(idempotency_key=idempotency_key),
            timeout=self.timeout,
        )
        data = resp.json() if resp.content else {}
        if not resp.ok:
            logger.error("Cashfree create_order failed [%s]: %s", resp.status_code, data)
            raise ValidationError(data.get("message") or "Failed to create Cashfree payment order.")
        return data

    def get_order(self, order_id: str) -> Dict[str, Any]:
        """Fetch current order status and amount from Cashfree."""
        url = f"{self.base_url}/orders/{order_id}"
        resp = requests.get(url, headers=self._headers(), timeout=self.timeout)
        data = resp.json() if resp.content else {}
        if not resp.ok:
            logger.error("Cashfree get_order failed [%s]: %s", resp.status_code, data)
            raise ValidationError(data.get("message") or "Failed to fetch Cashfree order status.")
        return data

    def get_order_payments(self, order_id: str) -> List[Dict[str, Any]]:
        """Fetch all payment attempts for a Cashfree order."""
        url = f"{self.base_url}/orders/{order_id}/payments"
        resp = requests.get(url, headers=self._headers(), timeout=self.timeout)
        data = resp.json() if resp.content else []
        if not resp.ok:
            logger.warning("Cashfree get_order_payments failed [%s]: %s", resp.status_code, data)
            return []
        return data if isinstance(data, list) else []

    def verify_webhook_signature(self, raw_body: bytes, timestamp: str, signature: str) -> bool:
        """Verify Cashfree webhook HMAC-SHA256 signature (x-webhook-signature)."""
        if not self.secret_key or not timestamp or not signature:
            return False
        signed_payload = timestamp.encode("utf-8") + raw_body
        digest = hmac.new(
            self.secret_key.encode("utf-8"),
            signed_payload,
            hashlib.sha256,
        ).digest()
        computed = base64.b64encode(digest).decode("utf-8")
        return hmac.compare_digest(computed, signature.strip())
