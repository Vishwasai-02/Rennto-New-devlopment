"""Core system services: diagnostics, connectivity probes, and maintenance."""
from __future__ import annotations

import logging
from typing import Any, Dict, Tuple
from django.db import connection
from django.utils import timezone

logger = logging.getLogger(__name__)


def check_database_connectivity() -> Tuple[bool, str]:
    """
    Execute active probe against the configured database.
    Returns (is_healthy, status_message).
    """
    try:
        with connection.cursor() as cursor:
            cursor.execute("SELECT 1")
            cursor.fetchone()
        return True, "healthy"
    except Exception as exc:
        logger.error("Core database probe failed: %s", exc)
        return False, f"unhealthy: {exc}"


def get_platform_health_status() -> Dict[str, Any]:
    """Aggregate overall system health across dependencies."""
    db_healthy, db_status = check_database_connectivity()
    overall_status = "UP" if db_healthy else "DEGRADED"

    return {
        "status": overall_status,
        "timestamp": timezone.now().isoformat(),
        "services": {
            "database": db_status,
        },
    }
