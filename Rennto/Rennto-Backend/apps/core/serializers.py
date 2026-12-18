"""Serializers for Core platform diagnostics and health monitoring."""
from __future__ import annotations

from rest_framework import serializers


class HealthServiceStatusSerializer(serializers.Serializer):
    """Serializer for individual sub-service operational status."""
    database = serializers.CharField(help_text="Database connectivity probe status")


class HealthDataSerializer(serializers.Serializer):
    """Serializer for overall platform health status data."""
    status = serializers.CharField(help_text="Global system status: UP or DEGRADED")
    timestamp = serializers.CharField(help_text="ISO 8601 UTC timestamp")
    services = HealthServiceStatusSerializer(help_text="Service dependency statuses")


class HealthResponseSerializer(serializers.Serializer):
    """Standardized API response serializer for /health endpoint."""
    success = serializers.BooleanField(default=True)
    data = HealthDataSerializer()
    meta = serializers.DictField()

