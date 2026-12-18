"""Safe Redis / LocMem cache utilities with graceful fallback and prefix invalidation."""
from __future__ import annotations

import logging
from typing import Any, Callable, Iterable, TypeVar

from django.core.cache import cache

logger = logging.getLogger(__name__)
T = TypeVar("T")


def cached_get_or_set(key: str, loader: Callable[[], T], timeout: int = 30) -> T:
    """
    Fetch `key` from Django cache (Redis in prod, LocMem locally).
    On cache miss or cache backend error, executes `loader()` and stores result safely.
    """
    try:
        cached_val = cache.get(key)
        if cached_val is not None:
            return cached_val
    except Exception as exc:
        logger.warning("Cache get failed for %s: %s", key, exc)

    value = loader()
    try:
        cache.set(key, value, timeout=timeout)
    except Exception as exc:
        logger.warning("Cache set failed for %s: %s", key, exc)
    return value


def invalidate_cache_keys(keys: Iterable[str]) -> None:
    """Safely delete one or more cache keys without raising on backend errors."""
    for key in keys:
        if not key:
            continue
        try:
            cache.delete(key)
        except Exception as exc:
            logger.warning("Cache delete failed for %s: %s", key, exc)


def _owner_cache_version_key(user_id: Any) -> str:
    return f"rennto:owner_cache_ver:{user_id}"


def get_owner_cache_version(user_id: Any) -> int:
    try:
        val = cache.get(_owner_cache_version_key(user_id))
        return int(val) if val is not None else 0
    except Exception:
        return 0


def bump_owner_cache_version(user_id: Any) -> None:
    if not user_id:
        return
    ver_key = _owner_cache_version_key(user_id)
    try:
        next_ver = get_owner_cache_version(user_id) + 1
        cache.set(ver_key, next_ver, timeout=86400)
    except Exception as exc:
        logger.warning("Cache version bump failed for %s: %s", ver_key, exc)


def owner_data_cache_key(user_id: Any, phone: str = "", prop_scope: str = "") -> str:
    ver = get_owner_cache_version(user_id)
    scope = prop_scope.strip() if prop_scope else "default"
    return f"rennto:owner_data:{user_id}:v{ver}:{phone or 'me'}:{scope}"


def owner_payments_cache_key(owner_id: Any, phone: str = "", prop_scope: str = "") -> str:
    ver = get_owner_cache_version(owner_id)
    scope = prop_scope.strip() if prop_scope else "all"
    return f"rennto:owner_payments:{owner_id}:v{ver}:{phone or 'me'}:{scope}"


def tenant_stay_cache_key(user_id: Any) -> str:
    return f"rennto:tenant_stay:{user_id}"
