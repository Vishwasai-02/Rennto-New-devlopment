"""Repository for PaymentTransaction aggregate."""
from __future__ import annotations

from decimal import Decimal
from typing import Any, Optional
import uuid
from django.db.models import QuerySet
from django.utils import timezone

from apps.payments.infrastructure.models import PaymentOrder, PaymentTransaction


class PaymentTransactionRepository:
    """Data access layer for PaymentTransaction entity."""

    @staticmethod
    def create_transaction(
        tenant: Any,
        amount: Any,
        order: Optional[PaymentOrder] = None,
        owner: Optional[Any] = None,
        joining_request: Optional[Any] = None,
        property_obj: Optional[Any] = None,
        transaction_id: str = "",
        transaction_type: str = PaymentTransaction.TransactionType.PAYMENT,
        payment_type: str = PaymentTransaction.PaymentType.ADVANCE,
        payment_method: str = PaymentTransaction.PaymentMethod.CASHFREE,
        status: str = PaymentTransaction.Status.SUCCESS,
        payment_proof_image: str = "",
        gateway_name: str = "",
        gateway_order_id: str = "",
        gateway_payment_id: str = "",
        gateway_status: str = "",
        gateway_response: Optional[dict] = None,
        notes: str = "",
        paid_at: Optional[Any] = None,
    ) -> PaymentTransaction:
        if not transaction_id:
            transaction_id = f"TXN-{uuid.uuid4().hex[:12].upper()}"

        return PaymentTransaction.objects.create(
            order=order,
            transaction_id=transaction_id,
            tenant=tenant,
            owner=owner,
            joining_request=joining_request,
            property=property_obj,
            amount=Decimal(str(amount)),
            transaction_type=transaction_type,
            payment_type=payment_type,
            payment_method=payment_method,
            status=status,
            payment_proof_image=payment_proof_image,
            gateway_name=gateway_name,
            gateway_order_id=gateway_order_id,
            gateway_payment_id=gateway_payment_id,
            gateway_status=gateway_status,
            gateway_response=gateway_response or {},
            notes=notes,
            paid_at=paid_at if paid_at is not None else (timezone.now() if status == PaymentTransaction.Status.SUCCESS else None),
        )

    @staticmethod
    def get_by_transaction_id(transaction_id: str) -> Optional[PaymentTransaction]:
        return PaymentTransaction.objects.filter(transaction_id=transaction_id).first()

    @staticmethod
    def list_for_tenant(tenant: Any) -> QuerySet[PaymentTransaction]:
        return PaymentTransaction.objects.filter(tenant=tenant).order_by("-created_at")

    @staticmethod
    def list_for_joining_request(joining_request: Any) -> QuerySet[PaymentTransaction]:
        return PaymentTransaction.objects.filter(joining_request=joining_request).order_by("-created_at")


__all__ = ["PaymentTransactionRepository"]
