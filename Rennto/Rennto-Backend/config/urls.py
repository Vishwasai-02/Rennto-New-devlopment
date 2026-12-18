"""Root URL configuration for Rennto platform backend."""
from __future__ import annotations

import os
from django.contrib import admin
from django.urls import include, path

from drf_spectacular.views import (
    SpectacularAPIView,
    SpectacularRedocView,
    SpectacularSwaggerView,
)

from apps.core.views import LiveEventsView

API_VERSION = os.getenv("API_VERSION", "v1")
api_prefix = f"api/{API_VERSION}/"

urlpatterns = [
    # Admin
    path("admin/", admin.site.urls),

    # Health Check & Live Event Stream
    path("health", include("apps.core.urls")),
    path(f"{api_prefix}health", include("apps.core.urls")),
    path(f"{api_prefix}events/live", LiveEventsView.as_view(), name="live-events"),
    path(f"{api_prefix}events/live/", LiveEventsView.as_view(), name="live-events-slash"),
    path("api/events/live", LiveEventsView.as_view(), name="api-live-events"),
    path("api/events/live/", LiveEventsView.as_view(), name="api-live-events-slash"),

    # OpenAPI Documentation
    path("api/schema/", SpectacularAPIView.as_view(), name="schema"),
    path(
        "api/docs/",
        SpectacularSwaggerView.as_view(url_name="schema"),
        name="swagger-ui",
    ),
    path(
        "api/redoc/",
        SpectacularRedocView.as_view(url_name="schema"),
        name="redoc",
    ),

    # Canonical Versioned API Routes (/api/v1/...)
    path(api_prefix, include("apps.identity.urls")),
    path(api_prefix, include("apps.api.owner.urls")),
    path(api_prefix, include("apps.api.tenant.urls")),
    path(api_prefix, include("apps.properties.urls")),
    path(api_prefix, include("apps.rooms.urls")),
    path(api_prefix, include("apps.support.urls")),

    # Direct /api/ compatibility for frontend calls
    path("api/", include("apps.api.owner.urls")),
    path("api/", include("apps.identity.urls")),
    path("api/", include("apps.properties.urls")),
    path("api/", include("apps.api.tenant.urls")),
    path("api/", include("apps.rooms.urls")),
    path("api/", include("apps.support.urls")),

    # Nested versioned compatibility (/api/v1/api/...)
    path(f"{api_prefix}api/", include("apps.api.owner.urls")),
    path(f"{api_prefix}api/", include("apps.identity.urls")),
    path(f"{api_prefix}api/", include("apps.properties.urls")),
    path(f"{api_prefix}api/", include("apps.api.tenant.urls")),
    path(f"{api_prefix}api/", include("apps.rooms.urls")),
    path(f"{api_prefix}api/", include("apps.support.urls")),
]
