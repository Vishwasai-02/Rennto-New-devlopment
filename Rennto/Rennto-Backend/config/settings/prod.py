"""Production environment settings."""
import os
from pathlib import Path
from django.core.exceptions import ImproperlyConfigured
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent.parent
# Load .env.production first if present so production DB and cloud settings take precedence
if (BASE_DIR / ".env.production").exists():
    load_dotenv(BASE_DIR / ".env.production", override=True)

from .base import *

DEBUG = False

# Production Secret Key validation (fail fast instead of generating ephemeral per-worker keys)
_env_secret = os.getenv("SECRET_KEY", "")
_prod_secret = os.getenv("PRODUCTION_SECRET_KEY", "")
raw_secret = (
    _env_secret
    if (_env_secret and not _env_secret.startswith("django-insecure-") and len(_env_secret) >= 50)
    else _prod_secret
)
if not raw_secret or raw_secret.startswith("django-insecure-") or len(raw_secret) < 50:
    raise ImproperlyConfigured(
        "A production SECRET_KEY (or PRODUCTION_SECRET_KEY) of at least 50 characters "
        "not starting with 'django-insecure-' must be set."
    )
SECRET_KEY = raw_secret
SIMPLE_JWT["SIGNING_KEY"] = os.getenv("JWT_SIGNING_KEY", SECRET_KEY)

raw_allowed_hosts = os.getenv("ALLOWED_HOSTS", "")
if raw_allowed_hosts:
    ALLOWED_HOSTS = [host.strip() for host in raw_allowed_hosts.split(",") if host.strip()]
else:
    ALLOWED_HOSTS = [".onrender.com", "rennto-platform.onrender.com", "localhost", "127.0.0.1"]

CORS_ALLOW_ALL_ORIGINS = os.getenv("CORS_ALLOW_ALL_ORIGINS", "False").lower() in ("true", "1")
raw_cors = os.getenv("CORS_ALLOWED_ORIGINS", "")
if raw_cors:
    CORS_ALLOWED_ORIGINS = [origin.strip() for origin in raw_cors.split(",") if origin.strip()]

SECURE_PROXY_SSL_HEADER = ("HTTP_X_FORWARDED_PROTO", "https")
SECURE_SSL_REDIRECT = os.getenv("SECURE_SSL_REDIRECT", "True").lower() in ("true", "1")
SESSION_COOKIE_SECURE = True
CSRF_COOKIE_SECURE = True
SECURE_HSTS_SECONDS = int(os.getenv("SECURE_HSTS_SECONDS", "31536000"))
SECURE_HSTS_INCLUDE_SUBDOMAINS = True
SECURE_HSTS_PRELOAD = True

SILENCED_SYSTEM_CHECKS = ["auth.E003", "drf_spectacular.W001", "drf_spectacular.W002"]

# Production Redis cache hardening (shared across Gunicorn workers)
if REDIS_URL:
    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": REDIS_URL,
            "KEY_PREFIX": os.getenv("CACHE_KEY_PREFIX", "rennto_prod"),
            "TIMEOUT": int(os.getenv("CACHE_DEFAULT_TIMEOUT", "300")),
            "OPTIONS": {
                "socket_connect_timeout": 5,
                "socket_timeout": 5,
                "retry_on_timeout": True,
            },
        }
    }
else:
    import warnings

    warnings.warn(
        "REDIS_URL is not set in production; falling back to per-worker LocMemCache.",
        RuntimeWarning,
    )


