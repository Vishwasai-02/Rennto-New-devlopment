"""AppConfig for Tenant API."""
from django.apps import AppConfig


class TenantApiConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.api.tenant"
    verbose_name = "Tenant API Endpoints"
