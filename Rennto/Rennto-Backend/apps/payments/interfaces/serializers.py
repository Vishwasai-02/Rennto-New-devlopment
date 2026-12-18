"""Serializers for Payments bounded context."""
from __future__ import annotations

from rest_framework import serializers
from apps.payments.infrastructure.models import PaymentTransaction


class PaymentTransactionSerializer(serializers.ModelSerializer):
    transactionId = serializers.CharField(source="transaction_id", read_only=True)
    tenantId = serializers.CharField(source="tenant.id", read_only=True)
    propertyId = serializers.CharField(source="property.id", read_only=True)
    joiningRequestId = serializers.CharField(source="joining_request.id", read_only=True)
    transactionType = serializers.CharField(source="transaction_type", read_only=True)
    paymentType = serializers.CharField(source="payment_type", read_only=True)
    paymentMethod = serializers.CharField(source="payment_method", read_only=True)
    paymentProofImage = serializers.CharField(source="payment_proof_image", read_only=True)
    paidAt = serializers.DateTimeField(source="paid_at", read_only=True)
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = PaymentTransaction
        fields = [
            "id",
            "transactionId",
            "tenantId",
            "propertyId",
            "joiningRequestId",
            "amount",
            "currency",
            "transactionType",
            "paymentType",
            "paymentMethod",
            "status",
            "paymentProofImage",
            "gatewayName",
            "paidAt",
            "createdAt",
        ]


__all__ = ["PaymentTransactionSerializer"]
