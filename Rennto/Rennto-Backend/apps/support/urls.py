"""URL routing for Rennto Support endpoints (with and without trailing slash)."""
from django.urls import path

from apps.support.views import (
    SupportCatalogView,
    SupportConfigView,
    SupportContextView,
    SupportNavigateView,
    SupportTicketListCreateView,
)

urlpatterns = [
    path("support/config", SupportConfigView.as_view(), name="support-config"),
    path("support/config/", SupportConfigView.as_view(), name="support-config-slash"),
    path("support/catalog", SupportCatalogView.as_view(), name="support-catalog"),
    path("support/catalog/", SupportCatalogView.as_view(), name="support-catalog-slash"),
    path("support/navigate", SupportNavigateView.as_view(), name="support-navigate"),
    path("support/navigate/", SupportNavigateView.as_view(), name="support-navigate-slash"),
    path("support/context", SupportContextView.as_view(), name="support-context"),
    path("support/context/", SupportContextView.as_view(), name="support-context-slash"),
    path("support/tickets", SupportTicketListCreateView.as_view(), name="support-tickets"),
    path("support/tickets/", SupportTicketListCreateView.as_view(), name="support-tickets-slash"),
]

