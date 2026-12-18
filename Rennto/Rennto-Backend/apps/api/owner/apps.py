"""AppConfig for Owner API."""
from django.apps import AppConfig


class OwnerApiConfig(AppConfig):
    default_auto_field = "django.db.models.BigAutoField"
    name = "apps.api.owner"
    verbose_name = "Owner API Endpoints"
