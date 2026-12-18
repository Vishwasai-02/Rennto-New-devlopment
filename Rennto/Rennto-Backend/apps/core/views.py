"""Health check view for platform readiness and liveness."""
from __future__ import annotations

from datetime import timedelta
from django.db import connection
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.core.models import DomainEventOutbox
from apps.core.realtime import get_latest_live_event_ts
from apps.core.serializers import HealthResponseSerializer
from apps.core.services import get_platform_health_status
from shared.response import standard_response


class HealthCheckView(APIView):
    """Liveness and readiness probe endpoint."""
    permission_classes = [AllowAny]

    @extend_schema(
        summary="Service Health Check",
        description="Returns liveness status and database connectivity.",
        responses={200: HealthResponseSerializer},
    )
    def get(self, request: Request) -> Response:
        data = get_platform_health_status()
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=data, meta={"requestId": request_id})


class LiveEventsView(APIView):
    """
    Fast incremental live-event feed backed by Redis/LocMem cache + DomainEventOutbox.
    Returns immediately from cache when no new events have occurred since `since`.
    """
    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        since_raw = str(request.query_params.get("since") or "").strip()
        request_id = getattr(request, "request_id", "req_unknown")
        latest_cached = get_latest_live_event_ts()

        if since_raw and latest_cached and latest_cached <= since_raw:
            return standard_response(
                data={"events": [], "cursor": latest_cached},
                meta={"requestId": request_id},
            )

        since_dt = parse_datetime(since_raw) if since_raw else None
        if not since_dt:
            since_dt = timezone.now() - timedelta(seconds=60)

        events_qs = (
            DomainEventOutbox.objects.filter(created_at__gt=since_dt)
            .order_by("created_at")[:50]
        )
        events = [
            {
                "id": str(ev.id),
                "eventName": ev.event_name,
                "aggregateType": ev.aggregate_type,
                "aggregateId": ev.aggregate_id,
                "createdAt": ev.created_at.isoformat(),
            }
            for ev in events_qs
        ]
        next_cursor = events[-1]["createdAt"] if events else (latest_cached or timezone.now().isoformat())
        return standard_response(
            data={"events": events, "cursor": next_cursor},
            meta={"requestId": request_id},
        )
