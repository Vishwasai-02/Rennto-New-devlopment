"""Serializers for Rennto Support navigation, configuration, and tickets."""
from __future__ import annotations

import re
from typing import Any, Dict

from rest_framework import serializers

from apps.support.models import SupportTicket
from shared.utils import to_snake_case_dict


class SupportNavigateRequestSerializer(serializers.Serializer):
    action = serializers.CharField(required=False, default="init")
    language = serializers.CharField(required=False, default="en")
    user_type = serializers.ChoiceField(
        choices=["tenant", "owner"],
        required=False,
        allow_blank=True,
        allow_null=True,
    )
    category_id = serializers.CharField(required=False, allow_blank=True, allow_null=True)
    question_id = serializers.CharField(required=False, allow_blank=True, allow_null=True)

    def to_internal_value(self, data: Any) -> Dict[str, Any]:
        if isinstance(data, dict):
            normalized = to_snake_case_dict(data)
            return super().to_internal_value(normalized)
        return super().to_internal_value(data)


class CreateSupportTicketSerializer(serializers.Serializer):
    user_type = serializers.ChoiceField(choices=["tenant", "owner"])
    user_id = serializers.CharField(required=False, allow_blank=True, default="")
    category_id = serializers.CharField(max_length=64)
    issue_id = serializers.CharField(max_length=64)
    property_id = serializers.CharField(max_length=64, required=False, allow_blank=True, default="")
    booking_id = serializers.CharField(max_length=64, required=False, allow_blank=True, default="")
    transaction_reference = serializers.CharField(max_length=100, required=False, allow_blank=True, default="")
    contact_name = serializers.CharField(max_length=120, required=False, allow_blank=True, default="")
    contact_phone = serializers.CharField(max_length=20, required=False, allow_blank=True, default="")
    contact_email = serializers.EmailField(max_length=160, required=False, allow_blank=True, default="")
    issue_option_id = serializers.CharField(max_length=64, required=False, allow_blank=True, default="")
    issue_description = serializers.CharField(max_length=500, required=False, allow_blank=True, default="")
    language = serializers.CharField(max_length=10, required=False, default="en")

    def to_internal_value(self, data: Any) -> Dict[str, Any]:
        if isinstance(data, dict):
            normalized = to_snake_case_dict(data)
            return super().to_internal_value(normalized)
        return super().to_internal_value(data)

    def validate(self, attrs: Dict[str, Any]) -> Dict[str, Any]:
        sensitive_pattern = re.compile(r"\b(?:otp|cvv|pin|password)\b", re.IGNORECASE)
        for field_name in ("issue_description", "property_id", "booking_id", "transaction_reference"):
            val = str(attrs.get(field_name) or "")
            if sensitive_pattern.search(val):
                raise serializers.ValidationError(
                    {field_name: "Do not include passwords, OTPs, CVV, or PINs in support tickets."}
                )
        return attrs


class SupportTicketSerializer(serializers.ModelSerializer):
    class Meta:
        model = SupportTicket
        fields = [
            "id",
            "ticket_reference",
            "user_type",
            "user_id_ref",
            "category_id",
            "category_label",
            "issue_id",
            "issue_label",
            "property_id",
            "booking_id",
            "transaction_reference",
            "contact_name",
            "contact_phone",
            "contact_email",
            "issue_option_id",
            "issue_description",
            "language",
            "status",
            "priority",
            "created_at",
        ]

