"""Core models including BaseModel and transactional DomainEventOutbox."""
from __future__ import annotations

import uuid
from typing import Any
from django.db import models
from django.utils import timezone


class ActiveManager(models.Manager):
    """Manager that excludes soft-deleted records by default."""

    def get_queryset(self) -> models.QuerySet:
        return super().get_queryset().filter(is_deleted=False)


class BaseModel(models.Model):
    """
    Abstract base model providing:
    - UUID primary key
    - Auto timestamps (created_at, updated_at)
    - Soft delete flag and active-only default manager
    """

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)
    is_deleted = models.BooleanField(default=False, db_index=True)

    objects = ActiveManager()
    all_objects = models.Manager()

    class Meta:
        abstract = True
        ordering = ["-created_at"]

    def soft_delete(self) -> None:
        """Mark record as soft-deleted."""
        self.is_deleted = True
        self.save(update_fields=["is_deleted", "updated_at"])

    def restore(self) -> None:
        """Restore soft-deleted record."""
        self.is_deleted = False
        self.save(update_fields=["is_deleted", "updated_at"])


class DomainEventOutbox(models.Model):
    """
    Transactional Outbox pattern table for reliable asynchronous domain event dispatch.
    Events are recorded in the same database transaction as aggregate state changes.
    """

    class Status(models.TextChoices):
        PENDING = "PENDING", "Pending"
        PUBLISHED = "PUBLISHED", "Published"
        FAILED = "FAILED", "Failed"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    event_name = models.CharField(max_length=120, db_index=True)
    aggregate_type = models.CharField(max_length=80, db_index=True)
    aggregate_id = models.CharField(max_length=80, db_index=True)
    payload = models.JSONField(default=dict)
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    retry_count = models.PositiveIntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)
    published_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        app_label = "core"
        db_table = "domain_event_outbox"
        ordering = ["created_at"]
        indexes = [
            models.Index(fields=["status", "created_at"]),
        ]

    def mark_published(self) -> None:
        """Mark event as successfully published to broker/celery."""
        self.status = self.Status.PUBLISHED
        self.published_at = timezone.now()
        self.save(update_fields=["status", "published_at"])

    def mark_failed(self) -> None:
        """Increment retry count and mark failed if retries exceeded."""
        self.retry_count += 1
        if self.retry_count >= 5:
            self.status = self.Status.FAILED
        self.save(update_fields=["retry_count", "status"])
