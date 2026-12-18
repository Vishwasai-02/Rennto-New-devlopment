"""Normalized Payment models: PaymentOrder, PaymentTransaction, and PaymentWebhookEvent."""
from __future__ import annotations

from decimal import Decimal
from django.db import models
from apps.core.models import BaseModel


class PaymentOrder(BaseModel):
    """
    Normalized payment order representing a single checkout intent (Cashfree or local Bypass).
    One PaymentOrder can have multiple PaymentTransaction attempts and PaymentWebhookEvents.
    """

    class Status(models.TextChoices):
        CREATED = "CREATED", "Created"
        PENDING = "PENDING", "Pending"
        PAID = "PAID", "Paid"
        FAILED = "FAILED", "Failed"
        EXPIRED = "EXPIRED", "Expired"
        CANCELLED = "CANCELLED", "Cancelled"

    order_id = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
        help_text="Merchant-generated unique order identifier",
    )
    cf_order_id = models.CharField(
        max_length=100,
        blank=True,
        default="",
        db_index=True,
        help_text="Cashfree internal order ID",
    )
    payment_session_id = models.TextField(
        blank=True,
        default="",
        help_text="Cashfree payment_session_id for checkout SDK",
    )
    tenant = models.ForeignKey(
        "tenants.Tenant",
        on_delete=models.CASCADE,
        related_name="payment_orders",
        db_index=True,
    )
    owner = models.ForeignKey(
        "owners.Owner",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="payment_orders",
        db_index=True,
    )
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="payment_orders",
        db_index=True,
    )
    joining_request = models.ForeignKey(
        "tenants.TenantJoiningRequest",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="payment_orders",
        db_index=True,
    )
    payment_type = models.CharField(
        max_length=30,
        default="Rent",
    )
    expected_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        help_text="Server-validated amount expected for this order",
    )
    paid_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=Decimal("0.00"),
        help_text="Confirmed paid amount",
    )
    currency = models.CharField(max_length=10, default="INR")
    gateway_name = models.CharField(max_length=30, default="CASHFREE", db_index=True)
    is_bypass = models.BooleanField(default=False)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.CREATED,
        db_index=True,
    )
    idempotency_key = models.CharField(
        max_length=128,
        unique=True,
        null=True,
        blank=True,
        help_text="Optional client idempotency key to prevent duplicate orders",
    )
    notes = models.TextField(blank=True, default="")
    paid_at = models.DateTimeField(null=True, blank=True, db_index=True)
    expires_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        app_label = "payments"
        db_table = "payment_orders"
        ordering = ["-created_at"]
        verbose_name = "Payment Order"
        verbose_name_plural = "Payment Orders"
        indexes = [
            models.Index(fields=["tenant", "status"]),
            models.Index(fields=["owner", "status"]),
            models.Index(fields=["joining_request", "status"]),
        ]

    def __str__(self) -> str:
        return f"PaymentOrder: {self.order_id} | {self.expected_amount} {self.currency} [{self.status}]"


class PaymentTransaction(BaseModel):
    """
    Dedicated transaction ledger recording each payment attempt, advance, full rent, refund, and dispute.
    Normalized to link to PaymentOrder, Tenant, Owner, Property, and JoiningRequest.
    """

    class TransactionType(models.TextChoices):
        PAYMENT = "PAYMENT", "Payment"
        REFUND = "REFUND", "Refund"
        DISPUTE = "DISPUTE", "Dispute"
        ADJUSTMENT = "ADJUSTMENT", "Adjustment"

    class PaymentMethod(models.TextChoices):
        CASHFREE = "CASHFREE", "Cashfree"
        UPI = "UPI", "UPI"
        NET_BANKING = "NET_BANKING", "Net Banking"
        CARD = "CARD", "Credit/Debit Card"
        CASH = "CASH", "Cash"
        OTHER = "OTHER", "Other"

    class PaymentType(models.TextChoices):
        ADVANCE = "Advance", "Advance Payment"
        FULL = "Full", "Full Payment"
        RENT = "Rent", "Monthly Rent"
        SECURITY_DEPOSIT = "Security Deposit", "Security Deposit"
        REFUND = "Refund", "Refund"

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        SUCCESS = "SUCCESS", "Success"
        FAILED = "FAILED", "Failed"
        REFUNDED = "REFUNDED", "Refunded"
        DISPUTED = "DISPUTED", "Disputed"

    order = models.ForeignKey(
        PaymentOrder,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="transactions",
        db_index=True,
    )
    transaction_id = models.CharField(
        max_length=100,
        unique=True,
        db_index=True,
        help_text="Unique transaction or reference identifier (Cashfree/Gateway/Internal)",
    )
    tenant = models.ForeignKey(
        "tenants.Tenant",
        on_delete=models.CASCADE,
        related_name="payment_transactions",
        db_index=True,
    )
    owner = models.ForeignKey(
        "owners.Owner",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="payment_transactions",
        db_index=True,
    )
    joining_request = models.ForeignKey(
        "tenants.TenantJoiningRequest",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="payment_transactions",
        db_index=True,
    )
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="payment_transactions",
        db_index=True,
    )
    amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        help_text="Transaction amount in specified currency",
    )
    currency = models.CharField(max_length=10, default="INR")
    transaction_type = models.CharField(
        max_length=20,
        choices=TransactionType.choices,
        default=TransactionType.PAYMENT,
        db_index=True,
    )
    payment_type = models.CharField(
        max_length=30,
        choices=PaymentType.choices,
        default=PaymentType.ADVANCE,
    )
    payment_method = models.CharField(
        max_length=30,
        choices=PaymentMethod.choices,
        default=PaymentMethod.CASHFREE,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.SUCCESS,
        db_index=True,
    )
    payment_proof_image = models.TextField(
        blank=True,
        default="",
        help_text="Screenshot or payment receipt URL",
    )
    gateway_name = models.CharField(max_length=50, blank=True, default="")
    gateway_order_id = models.CharField(max_length=100, blank=True, default="")
    gateway_payment_id = models.CharField(max_length=100, blank=True, default="")
    gateway_status = models.CharField(max_length=50, blank=True, default="")
    gateway_response = models.JSONField(default=dict, blank=True)
    notes = models.TextField(blank=True, default="")
    paid_at = models.DateTimeField(null=True, blank=True, db_index=True)

    class Meta:
        app_label = "payments"
        db_table = "payment_transactions"
        ordering = ["-created_at"]
        verbose_name = "Payment Transaction"
        verbose_name_plural = "Payment Transactions"
        indexes = [
            models.Index(fields=["tenant", "status"]),
            models.Index(fields=["owner", "status"]),
            models.Index(fields=["property", "status"]),
            models.Index(fields=["joining_request", "status"]),
            models.Index(fields=["gateway_order_id"]),
        ]

    def __str__(self) -> str:
        return f"PaymentTransaction: {self.transaction_id} | {self.amount} {self.currency} [{self.status}]"


class PaymentWebhookEvent(BaseModel):
    """
    Idempotent audit log of payment gateway webhooks (Cashfree) to guarantee
    exactly-once processing under retries and concurrent callbacks.
    """

    event_id = models.CharField(
        max_length=150,
        unique=True,
        db_index=True,
        help_text="Unique idempotency key derived from gateway webhook headers/payload",
    )
    order = models.ForeignKey(
        PaymentOrder,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="webhook_events",
        db_index=True,
    )
    gateway_name = models.CharField(max_length=30, default="CASHFREE")
    event_type = models.CharField(max_length=100, blank=True, default="", db_index=True)
    signature = models.TextField(blank=True, default="")
    payload = models.JSONField(default=dict, blank=True)
    processed = models.BooleanField(default=False, db_index=True)
    processing_error = models.TextField(blank=True, default="")
    processed_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        app_label = "payments"
        db_table = "payment_webhook_events"
        ordering = ["-created_at"]
        verbose_name = "Payment Webhook Event"
        verbose_name_plural = "Payment Webhook Events"

    def __str__(self) -> str:
        return f"PaymentWebhookEvent: {self.event_id} [{self.event_type}] processed={self.processed}"
