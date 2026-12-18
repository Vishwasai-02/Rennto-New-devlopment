"""Support models: categories, questions, answers, settings, and support tickets."""
from __future__ import annotations

from django.conf import settings
from django.db import models

from apps.core.models import BaseModel
from shared.id_generator import generate_short_id


def generate_ticket_reference() -> str:
    """Generate a unique human-readable support ticket reference (e.g. SUP7K2M9X4)."""
    return generate_short_id("SUP", 10)


class SupportCategory(models.Model):
    """Database-backed support category scoped to tenant or owner."""

    class UserType(models.TextChoices):
        TENANT = "tenant", "Tenant"
        OWNER = "owner", "Property Owner"

    id = models.CharField(primary_key=True, max_length=64)
    user_type = models.CharField(max_length=16, choices=UserType.choices, db_index=True)
    title = models.CharField(max_length=160)
    icon = models.CharField(max_length=40, default="help-circle")
    display_order = models.PositiveIntegerField(default=0, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = "support"
        db_table = "support_categories"
        ordering = ["user_type", "display_order", "title"]
        indexes = [
            models.Index(fields=["user_type", "is_active", "display_order"]),
        ]

    def __str__(self) -> str:
        return f"[{self.user_type}] {self.title} ({self.id})"


class SupportQuestion(models.Model):
    """Database-backed support question belonging to a category and user type."""

    class UserType(models.TextChoices):
        TENANT = "tenant", "Tenant"
        OWNER = "owner", "Property Owner"

    id = models.CharField(primary_key=True, max_length=64)
    user_type = models.CharField(max_length=16, choices=UserType.choices, db_index=True)
    category = models.ForeignKey(
        SupportCategory,
        on_delete=models.CASCADE,
        related_name="questions",
        db_column="category_id",
        db_index=True,
    )
    title = models.CharField(max_length=200)
    display_order = models.PositiveIntegerField(default=0, db_index=True)
    is_active = models.BooleanField(default=True, db_index=True)
    is_emergency = models.BooleanField(default=False)
    applicable_fields = models.JSONField(default=list, blank=True)
    sub_options = models.JSONField(default=list, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = "support"
        db_table = "support_questions"
        ordering = ["category", "display_order", "title"]
        indexes = [
            models.Index(fields=["user_type", "category", "is_active", "display_order"]),
        ]

    def __str__(self) -> str:
        return f"[{self.user_type}/{self.category_id}] {self.title}"


class SupportAnswer(models.Model):
    """Predefined answer linked to a SupportQuestion."""

    question = models.OneToOneField(
        SupportQuestion,
        on_delete=models.CASCADE,
        related_name="answer_entry",
        db_column="question_id",
    )
    answer_text = models.TextField()
    is_active = models.BooleanField(default=True, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = "support"
        db_table = "support_answers"

    def __str__(self) -> str:
        return f"Answer for {self.question_id}"


class SupportSettings(models.Model):
    """Configured Rennto support helpline and chat settings."""

    key = models.CharField(primary_key=True, max_length=40, default="default")
    support_phone = models.CharField(
        max_length=24,
        blank=True,
        default="",
        help_text="Official Rennto helpline phone number (leave blank if unavailable)",
    )
    welcome_message = models.TextField(
        default="Hi! 👋 Welcome to Rennto Support.\n\nHow can I help you today?"
    )
    is_active = models.BooleanField(default=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        app_label = "support"
        db_table = "support_settings"
        verbose_name = "Support Settings"
        verbose_name_plural = "Support Settings"

    def __str__(self) -> str:
        return f"SupportSettings ({self.key}): {self.support_phone or 'No phone configured'}"


class SupportTicket(BaseModel):
    """
    Persisted support ticket created via the option-based Rennto Support workflow.
    Never collects passwords, OTPs, or full card/bank credentials.
    """

    class UserType(models.TextChoices):
        TENANT = "tenant", "Tenant"
        OWNER = "owner", "Property Owner"

    class Status(models.TextChoices):
        OPEN = "OPEN", "Open"
        IN_PROGRESS = "IN_PROGRESS", "In Progress"
        RESOLVED = "RESOLVED", "Resolved"
        CLOSED = "CLOSED", "Closed"

    class Priority(models.TextChoices):
        NORMAL = "NORMAL", "Normal"
        HIGH = "HIGH", "High"
        URGENT = "URGENT", "Urgent"

    ticket_reference = models.CharField(
        max_length=20,
        unique=True,
        db_index=True,
        default=generate_ticket_reference,
        editable=False,
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="support_tickets",
        db_index=True,
    )
    user_type = models.CharField(
        max_length=16,
        choices=UserType.choices,
        db_index=True,
    )
    user_id_ref = models.CharField(
        max_length=64,
        blank=True,
        default="",
        db_index=True,
        help_text="Authenticated Tenant ID, Owner ID, or User ID",
    )
    category_id = models.CharField(max_length=64, db_index=True)
    category_label = models.CharField(max_length=160)
    issue_id = models.CharField(max_length=64, db_index=True)
    issue_label = models.CharField(max_length=200)
    property_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    booking_id = models.CharField(max_length=64, blank=True, default="", db_index=True)
    transaction_reference = models.CharField(max_length=100, blank=True, default="", db_index=True)
    contact_name = models.CharField(max_length=120, blank=True, default="")
    contact_phone = models.CharField(max_length=20, blank=True, default="")
    contact_email = models.CharField(max_length=160, blank=True, default="")
    issue_option_id = models.CharField(max_length=64, blank=True, default="")
    issue_description = models.TextField(blank=True, default="")
    language = models.CharField(max_length=10, default="en")
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.OPEN,
        db_index=True,
    )
    priority = models.CharField(
        max_length=16,
        choices=Priority.choices,
        default=Priority.NORMAL,
        db_index=True,
    )
    metadata = models.JSONField(default=dict, blank=True)

    class Meta:
        app_label = "support"
        db_table = "support_tickets"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["user_type", "status", "created_at"]),
            models.Index(fields=["user", "created_at"]),
        ]

    def __str__(self) -> str:
        return f"{self.ticket_reference} [{self.user_type}:{self.issue_id}] ({self.status})"

