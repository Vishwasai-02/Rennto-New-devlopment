"""Owner model with mobile number as primary identity identifier and full KYC / ID fields."""
from __future__ import annotations

from django.conf import settings
from django.db import models
from shared.base_model import BaseModel
from shared.id_generator import generate_owner_id


class Owner(BaseModel):
    """
    Owner profile entity.
    The mobile number (+91XXXXXXXXXX) is unique, indexed, and is the main identity of the owner.
    Includes all fields from Owner registration forms: full_name, ID proof type & number, profile image, kyc status.
    """

    class KycStatus(models.TextChoices):
        PENDING = "PENDING", "Pending"
        VERIFIED = "VERIFIED", "Verified"
        REJECTED = "REJECTED", "Rejected"

    class Status(models.TextChoices):
        UNDER_REVIEW = "UNDER_REVIEW", "Under Review"
        ACTIVE = "ACTIVE", "Active"
        INACTIVE = "INACTIVE", "Inactive"
        SUSPENDED = "SUSPENDED", "Suspended"

    id = models.CharField(
        primary_key=True,
        max_length=10,
        default=generate_owner_id,
        editable=False,
    )
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="owner_profile",
        db_index=True,
    )
    mobile_number = models.CharField(
        max_length=15,
        unique=True,
        db_index=True,
        help_text="Primary identity of owner in E.164 format (+91XXXXXXXXXX)",
    )
    owner_id = models.CharField(
        max_length=10,
        unique=True,
        db_index=True,
        blank=True,
        help_text="Unique 10-digit owner identifier derived from owner phone number",
    )
    full_name = models.CharField(max_length=120, blank=True)
    id_type = models.CharField(
        max_length=50,
        blank=True,
        default="",
        help_text="Aadhaar Card, PAN Card, Voter ID",
    )
    id_number = models.CharField(
        max_length=50,
        blank=True,
        default="",
        help_text="Formatted ID proof number",
    )
    profile_image = models.TextField(blank=True, default="")
    kyc_status = models.CharField(
        max_length=20,
        choices=KycStatus.choices,
        default=KycStatus.PENDING,
        db_index=True,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.UNDER_REVIEW,
        db_index=True,
    )
    is_verified = models.BooleanField(default=False, db_index=True)
    emergency_contact = models.CharField(max_length=15, blank=True)

    def save(self, *args, **kwargs) -> None:
        if not self.owner_id and self.mobile_number:
            digits = "".join(filter(str.isdigit, self.mobile_number))
            self.owner_id = digits[-10:] if len(digits) >= 10 else digits.zfill(10)
        super().save(*args, **kwargs)

    class Meta:
        app_label = "owners"
        db_table = "owners"
        verbose_name = "Owner"
        verbose_name_plural = "Owners"

    def __str__(self) -> str:
        return f"Owner: {self.owner_id or self.mobile_number} ({self.full_name or 'Unnamed'})"


class OwnerExpense(BaseModel):
    """Owner property/operating expense record."""

    owner = models.ForeignKey(
        Owner,
        on_delete=models.CASCADE,
        related_name="expenses",
        db_index=True,
    )
    category = models.CharField(max_length=100, db_index=True)
    amount = models.DecimalField(max_digits=12, decimal_places=2)
    expense_date = models.CharField(max_length=40, db_index=True)
    description = models.TextField(blank=True, default="")

    class Meta:
        app_label = "owners"
        db_table = "owner_expenses"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["owner", "expense_date"]),
        ]

    def __str__(self) -> str:
        return f"Expense: {self.category} ({self.amount}) - {self.owner_id}"
