
"""Django base settings for Rennto platform backend."""

from __future__ import annotations

import os
from datetime import timedelta
from pathlib import Path

from dotenv import load_dotenv


# =========================================================
# BASE CONFIGURATION
# =========================================================

BASE_DIR = Path(__file__).resolve().parent.parent.parent

# Load local .env file.
# Render environment variables will be used in production.
if not os.getenv("DJANGO_SETTINGS_MODULE", "").endswith("prod"):
    load_dotenv(BASE_DIR / ".env", override=True)


SECRET_KEY = os.getenv(
    "SECRET_KEY",
    "django-insecure-rennto-platform-secret-key-change-in-production",
)

DEBUG = os.getenv("DEBUG", "True").lower() in ("true", "1", "yes")

ALLOWED_HOSTS = [
    host.strip()
    for host in os.getenv("ALLOWED_HOSTS", "*").split(",")
    if host.strip()
]

API_VERSION = os.getenv("API_VERSION", "v1")


# =========================================================
# INSTALLED APPLICATIONS
# =========================================================

INSTALLED_APPS = [
    # Django applications
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",

    # Third-party applications
    "rest_framework",
    "rest_framework_simplejwt",
    "rest_framework_simplejwt.token_blacklist",
    "corsheaders",
    "drf_spectacular",

    # Rennto domain applications
    "apps.core.apps.CoreConfig",
    "apps.identity.apps.IdentityConfig",
    "apps.owners.apps.OwnersConfig",
    "apps.tenants.apps.TenantsConfig",
    "apps.properties.apps.PropertiesConfig",
    "apps.payments.apps.PaymentsConfig",
    "apps.support.apps.SupportConfig",
]


# =========================================================
# MIDDLEWARE
# =========================================================

MIDDLEWARE = [
    "shared.middleware.request_id.RequestIdMiddleware",
    "shared.middleware.otp_rate_limit.OtpIpRateLimitMiddleware",

    "corsheaders.middleware.CorsMiddleware",
    "django.middleware.gzip.GZipMiddleware",

    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]


# =========================================================
# URL CONFIGURATION
# =========================================================

ROOT_URLCONF = "config.urls"

WSGI_APPLICATION = "config.wsgi.application"
ASGI_APPLICATION = "config.asgi.application"


# =========================================================
# TEMPLATES
# =========================================================

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "DIRS": [BASE_DIR / "templates"],
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.debug",
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]


# =========================================================
# DATABASE CONFIGURATION
# Supports local MySQL and Aiven Cloud MySQL
# =========================================================

DB_ENGINE = os.getenv("DB_ENGINE", "mysql").lower()

if DB_ENGINE in ("mysql", "mariadb"):

    db_options = {
        "charset": "utf8mb4",
        "init_command": "SET sql_mode='STRICT_TRANS_TABLES'",
    }

    # Aiven SSL certificate verification.
    # Leave DB_SSL_CA empty for local MySQL.
    DB_SSL_CA = os.getenv("DB_SSL_CA", "").strip()

    if DB_SSL_CA:
        ca_path = Path(DB_SSL_CA)

        if not ca_path.is_absolute():
            ca_path = BASE_DIR / ca_path

        db_options["ssl"] = {
            "ca": str(ca_path),
        }

    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.mysql",
            "NAME": os.getenv("DB_NAME", "Rennto_Platform"),
            "USER": os.getenv("DB_USER", "root"),
            "PASSWORD": os.getenv("DB_PASSWORD", ""),
            "HOST": os.getenv("DB_HOST", "127.0.0.1"),
            "PORT": os.getenv("DB_PORT", "3306"),
            "OPTIONS": db_options,
            "CONN_MAX_AGE": int(os.getenv("DB_CONN_MAX_AGE", "600")),
            "CONN_HEALTH_CHECKS": True,
        }
    }

elif DB_ENGINE == "sqlite":

    DATABASES = {
        "default": {
            "ENGINE": "django.db.backends.sqlite3",
            "NAME": BASE_DIR / "db.sqlite3",
        }
    }

else:
    raise ValueError(
        f"Unsupported DB_ENGINE: {DB_ENGINE}"
    )


# =========================================================
# CUSTOM USER MODEL
# =========================================================

AUTH_USER_MODEL = "identity.User"


# =========================================================
# PASSWORD VALIDATION
# =========================================================

AUTH_PASSWORD_VALIDATORS = [
    {
        "NAME": "django.contrib.auth.password_validation.UserAttributeSimilarityValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.MinimumLengthValidator",
        "OPTIONS": {"min_length": 6},
    },
    {
        "NAME": "django.contrib.auth.password_validation.CommonPasswordValidator",
    },
    {
        "NAME": "django.contrib.auth.password_validation.NumericPasswordValidator",
    },
]


# =========================================================
# INTERNATIONALIZATION
# =========================================================

LANGUAGE_CODE = "en-us"

TIME_ZONE = "Asia/Kolkata"

USE_I18N = False

USE_TZ = True


# =========================================================
# STATIC AND MEDIA FILES
# =========================================================

STATIC_URL = "/static/"

STATIC_ROOT = BASE_DIR / "staticfiles"

MEDIA_URL = "/media/"

MEDIA_ROOT = BASE_DIR / "mediafiles"

DEFAULT_AUTO_FIELD = "django.db.models.BigAutoField"

# User uniqueness is enforced on (mobile, role) so one mobile can hold separate OWNER and TENANT User rows.
SILENCED_SYSTEM_CHECKS = ["auth.E003"]


# =========================================================
# CORS CONFIGURATION
# =========================================================

CORS_ALLOW_ALL_ORIGINS = (
    os.getenv("CORS_ALLOW_ALL_ORIGINS", "False").lower()
    in ("true", "1", "yes")
)

CORS_ALLOWED_ORIGINS = [
    origin.strip()
    for origin in os.getenv("CORS_ALLOWED_ORIGINS", "").split(",")
    if origin.strip()
]

CORS_ALLOW_CREDENTIALS = True

CORS_ALLOW_HEADERS = [
    "accept",
    "accept-encoding",
    "authorization",
    "content-type",
    "dnt",
    "origin",
    "user-agent",
    "x-csrftoken",
    "x-requested-with",
    "x-request-id",
    "idempotency-key",
]


# =========================================================
# DJANGO REST FRAMEWORK
# =========================================================

REST_FRAMEWORK = {
    "DEFAULT_AUTHENTICATION_CLASSES": (
        "rest_framework_simplejwt.authentication.JWTAuthentication",
    ),

    "DEFAULT_PERMISSION_CLASSES": (
        "rest_framework.permissions.IsAuthenticated",
    ),

    "DEFAULT_PAGINATION_CLASS": "shared.pagination.StandardPagination",

    "PAGE_SIZE": 20,

    "EXCEPTION_HANDLER": "shared.error_handler.rennto_exception_handler",

    "DEFAULT_SCHEMA_CLASS": "drf_spectacular.openapi.AutoSchema",
}


# =========================================================
# SIMPLE JWT CONFIGURATION
# =========================================================

SIMPLE_JWT = {
     "SIGNING_KEY": os.getenv("JWT_SIGNING_KEY", SECRET_KEY),
    "ALGORITHM": "HS256",
    "ACCESS_TOKEN_LIFETIME": timedelta(
        minutes=int(os.getenv("JWT_ACCESS_MINUTES", "30"))
    ),

    "REFRESH_TOKEN_LIFETIME": timedelta(
        days=int(os.getenv("JWT_REFRESH_DAYS", "7"))
    ),

    "ROTATE_REFRESH_TOKENS": True,

    "BLACKLIST_AFTER_ROTATION": True,

    "UPDATE_LAST_LOGIN": True,

    "AUTH_HEADER_TYPES": ("Bearer",),

    "USER_ID_FIELD": "id",

    "USER_ID_CLAIM": "userId",

    "TOKEN_OBTAIN_SERIALIZER": (
        "apps.identity.infrastructure.jwt."
        "RenntoTokenObtainPairSerializer"
    ),
}


# =========================================================
# REDIS CACHE CONFIGURATION
# =========================================================

REDIS_URL = os.getenv("REDIS_URL", "").strip()

if REDIS_URL:

    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.redis.RedisCache",
            "LOCATION": REDIS_URL,
            "KEY_PREFIX": os.getenv("CACHE_KEY_PREFIX", "rennto"),
            "TIMEOUT": int(os.getenv("CACHE_DEFAULT_TIMEOUT", "300")),
            "OPTIONS": {
                "socket_connect_timeout": 5,
                "socket_timeout": 5,
            },
        }
    }

else:

    CACHES = {
        "default": {
            "BACKEND": "django.core.cache.backends.locmem.LocMemCache",
            "LOCATION": "rennto-cache",
        }
    }


# =========================================================
# OTP AND SMS PROVIDER CONFIGURATION
# =========================================================

OTP_PROVIDER = os.getenv("OTP_PROVIDER", "demo")

SMS_PROVIDER = os.getenv("SMS_PROVIDER", "demo")

# Keep API keys in environment variables, never hardcode them.
TWOFACTOR_API_KEY = os.getenv("TWOFACTOR_API_KEY", "")


# =========================================================
# OTP SECURITY CONFIGURATION
# =========================================================

OTP_EXPIRY_MINUTES = int(
    os.getenv("OTP_EXPIRY_MINUTES", "5")
)

OTP_MAX_ATTEMPTS = int(
    os.getenv("OTP_MAX_ATTEMPTS", "5")
)

OTP_RESEND_COOLDOWN_SECONDS = int(
    os.getenv("OTP_RESEND_COOLDOWN", "60")
)

OTP_IP_MAX_REQUESTS = int(
    os.getenv("OTP_IP_MAX_REQUESTS", "10")
)

OTP_IP_WINDOW_SECONDS = int(
    os.getenv("OTP_IP_WINDOW_SECONDS", "600")
)


# =========================================================
# SECURITY HEADERS
# =========================================================

SECURE_CONTENT_TYPE_NOSNIFF = True

X_FRAME_OPTIONS = "DENY"

SECURE_BROWSER_XSS_FILTER = True

if not DEBUG:
    SECURE_SSL_REDIRECT = (
        os.getenv("SECURE_SSL_REDIRECT", "True").lower()
        in ("true", "1", "yes")
    )

    SESSION_COOKIE_SECURE = True

    CSRF_COOKIE_SECURE = True

    SECURE_PROXY_SSL_HEADER = (
        "HTTP_X_FORWARDED_PROTO",
        "https",
    )


# =========================================================
# CASHFREE PAYMENT GATEWAY CONFIGURATION
# =========================================================

CASHFREE_API_VERSION = os.getenv("CASHFREE_API_VERSION", "2023-08-01")
CASHFREE_APP_ID = os.getenv("CASHFREE_APP_ID", "")
CASHFREE_SECRET_KEY = os.getenv("CASHFREE_SECRET_KEY", "")
CASHFREE_ENV = os.getenv("CASHFREE_ENV", "sandbox").lower()
CASHFREE_BASE_URL = (
    "https://api.cashfree.com/pg"
    if CASHFREE_ENV in ("prod", "production")
    else "https://sandbox.cashfree.com/pg"
)

# =========================================================
# SUPPORT CONFIGURATION
# =========================================================

RENNTO_SUPPORT_PHONE = os.getenv("RENNTO_SUPPORT_PHONE", "").strip()


# =========================================================
# OPENAPI / SWAGGER CONFIGURATION
# =========================================================

SPECTACULAR_SETTINGS = {
    "TITLE": "Rennto Platform API",

    "DESCRIPTION": (
        "Domain-Driven Design Modular Monolith REST Backend "
        "for Owner, Tenant, and Multi-Property Operations."
    ),

    "VERSION": "1.0.0",

    "SERVE_INCLUDE_SCHEMA": False,

    "COMPONENT_SPLIT_REQUEST": True,
}
