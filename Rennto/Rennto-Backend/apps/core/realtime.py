"""Lightweight real-time event hint cache backed by Django cache (Redis in prod, LocMem locally)."""
from __future__ import annotations

from django.core.cache import cache
from django.utils import timezone

LATEST_EVENT_CACHE_KEY = "rennto:latest_live_event_ts"


def mark_live_event_updated() -> str:
    """Record the timestamp of the latest domain event for fast O(1) client checks."""
    now_iso = timezone.now().isoformat()
    cache.set(LATEST_EVENT_CACHE_KEY, now_iso, timeout=300)
    return now_iso


def get_latest_live_event_ts() -> str:
    """Return the latest cached event timestamp or empty string."""
    return str(cache.get(LATEST_EVENT_CACHE_KEY) or "")
