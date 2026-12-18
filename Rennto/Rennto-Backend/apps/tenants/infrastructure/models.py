"""Tenant and TenantJoiningRequest models."""
from __future__ import annotations

from django.conf import settings
from django.db import models
from shared.base_model import BaseModel
from shared.id_generator import generate_tenant_id


class Tenant(BaseModel):
    """
    Tenant profile entity.
    The mobile number (+91XXXXXXXXXX) is unique, indexed, and is the login ID of the tenant.
    """

    class Status(models.TextChoices):
        ACTIVE = "ACTIVE", "Active"
        INACTIVE = "INACTIVE", "Inactive"
        BLACKLISTED = "BLACKLISTED", "Blacklisted"

    id = models.CharField(
        primary_key=True,
        max_length=10,
        default=generate_tenant_id,
        editable=False,
    )
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="tenant_profile",
        db_index=True,
    )
    mobile_number = models.CharField(
        max_length=15,
        unique=True,
        db_index=True,
        help_text="Login ID and primary identity of tenant (+91XXXXXXXXXX)",
    )
    full_name = models.CharField(max_length=120, blank=True)
    emergency_contact = models.CharField(max_length=15, blank=True)
    profile_image = models.TextField(blank=True, default="", help_text="Base64 or URL profile picture")
    gender = models.CharField(max_length=20, blank=True, default="")
    permanent_address = models.TextField(blank=True, default="")
    occupation = models.CharField(max_length=100, blank=True, default="")
    aadhaar_number = models.CharField(max_length=20, blank=True, default="")
    current_property_name = models.CharField(max_length=150, blank=True, default="", db_index=True)
    current_room = models.CharField(max_length=50, blank=True, default="")
    current_bed = models.CharField(max_length=50, blank=True, default="")
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.ACTIVE,
        db_index=True,
    )
    is_verified = models.BooleanField(default=False, db_index=True)

    class Meta:
        app_label = "tenants"
        db_table = "tenants"
        verbose_name = "Tenant"
        verbose_name_plural = "Tenants"

    def __str__(self) -> str:
        return f"Tenant: {self.mobile_number} ({self.full_name or 'Unnamed'})"


class TenantJoiningRequest(BaseModel):
    """
    Joining request created when a new tenant submits the Book Hostel form.
    Securely links Tenant, Property, and Owner.
    """

    class Category(models.TextChoices):
        NEW_TENANT = "New Tenant Joining", "New Tenant Joining"
        EXISTING_TENANT = "Existing Tenant", "Existing Tenant"

    class Status(models.TextChoices):
        PENDING = "Pending", "Pending"
        APPROVED = "Approved", "Approved"
        REJECTED = "Rejected", "Rejected"
        WITHDRAWN = "Withdrawn", "Withdrawn"

    class IDProofStatus(models.TextChoices):
        NOT_SUBMITTED = "Not Submitted", "Not Submitted"
        SUBMITTED = "Submitted", "Submitted"
        APPROVED = "Approved", "Approved"
        REJECTED = "Rejected", "Rejected"

    class PaymentStatus(models.TextChoices):
        PENDING = "Pending", "Pending"
        ADVANCE_PAID = "Advance Paid", "Advance Paid"
        FULLY_PAID = "Fully Paid", "Fully Paid"
        REFUND_INITIATED = "Refund Initiated", "Refund Initiated"
        REFUND_COMPLETED = "Refund Completed", "Refund Completed"

    class PaymentType(models.TextChoices):
        ADVANCE = "Advance", "Advance"
        FULL = "Full", "Full"

    class ACType(models.TextChoices):
        AC = "AC", "AC"
        NON_AC = "Non-AC", "Non-AC"

    tenant = models.ForeignKey(
        "tenants.Tenant",
        on_delete=models.CASCADE,
        related_name="joining_requests",
        db_index=True,
    )
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.CASCADE,
        related_name="joining_requests",
        db_index=True,
    )
    owner = models.ForeignKey(
        "owners.Owner",
        on_delete=models.CASCADE,
        related_name="received_joining_requests",
        db_index=True,
    )

    category = models.CharField(
        max_length=40,
        choices=Category.choices,
        default=Category.NEW_TENANT,
        db_index=True,
        help_text="Whether this is a New Tenant Joining or Existing Resident Allocation",
    )
    floor = models.CharField(
        max_length=60,
        blank=True,
        default="",
        help_text="Allocated or selected floor (e.g. Floor 2)",
    )
    room_number = models.CharField(
        max_length=60,
        blank=True,
        default="",
        help_text="Allocated or selected room number (e.g. 204)",
    )
    bed_number = models.CharField(
        max_length=60,
        blank=True,
        default="",
        help_text="Allocated or selected bed number (e.g. Bed 1)",
    )

    check_in_date = models.DateField(db_index=True)
    check_in_time = models.CharField(
        max_length=40,
        blank=True,
        default="",
        help_text="Recorded or scheduled check-in time (e.g. 10:30 AM)",
    )
    room_ac_type = models.CharField(
        max_length=20,
        choices=ACType.choices,
        default=ACType.NON_AC,
        db_index=True,
    )
    sharing = models.CharField(
        max_length=50,
        default="1 Sharing",
        help_text="Sharing preference selected by tenant (e.g. 2 Sharing, 5 Sharing)",
    )
    monthly_rent = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0.00,
        help_text="Monthly rent validated from property layout",
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    admin_note = models.TextField(blank=True, default="")

    # ID Proof Fields (Aadhaar Front & Back documents submitted after owner accepts request)
    aadhaar_number = models.CharField(
        max_length=20,
        blank=True,
        default="",
        help_text="12-digit Aadhaar number of tenant",
    )
    aadhaar_front_image = models.TextField(
        blank=True,
        default="",
        help_text="Aadhaar Front image URL or base64 data",
    )
    aadhaar_back_image = models.TextField(
        blank=True,
        default="",
        help_text="Aadhaar Back image URL or base64 data",
    )
    id_proof_status = models.CharField(
        max_length=20,
        choices=IDProofStatus.choices,
        default=IDProofStatus.NOT_SUBMITTED,
        db_index=True,
    )
    id_proof_submitted_at = models.DateTimeField(null=True, blank=True)
    id_proof_reviewed_at = models.DateTimeField(null=True, blank=True)
    id_proof_admin_note = models.TextField(blank=True, default="")

    # Move-in Payment Fields (Advance or Full Payment after ID proof is Approved)
    payment_status = models.CharField(
        max_length=20,
        choices=PaymentStatus.choices,
        default=PaymentStatus.PENDING,
        db_index=True,
    )
    payment_type = models.CharField(
        max_length=20,
        choices=PaymentType.choices,
        blank=True,
        default="",
        help_text="Advance or Full payment option selected by tenant",
    )
    paid_amount = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0.00,
        help_text="Amount paid by the tenant (advance amount or full rent)",
    )
    payment_transaction_id = models.CharField(
        max_length=100,
        blank=True,
        default="",
        help_text="UPI transaction reference or ID",
    )
    payment_proof_image = models.TextField(
        blank=True,
        default="",
        help_text="Payment screenshot/receipt image URL or base64 data",
    )
    paid_at = models.DateTimeField(null=True, blank=True)

    # Vacate / Check-out Tracking
    vacated_date = models.CharField(
        max_length=40,
        blank=True,
        default="",
        help_text="Recorded or scheduled vacate date (YYYY-MM-DD)",
    )
    vacated_time = models.CharField(
        max_length=40,
        blank=True,
        default="",
        help_text="Recorded or scheduled vacate time (e.g. 11:00 AM)",
    )
    vacated_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        app_label = "tenants"
        db_table = "tenant_joining_requests"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["owner", "status"]),
            models.Index(fields=["tenant", "status"]),
            models.Index(fields=["property", "status"]),
            models.Index(fields=["property", "status", "updated_at"]),
            models.Index(fields=["tenant", "status", "updated_at"]),
        ]

    def __str__(self) -> str:
        return f"JoiningRequest: {self.tenant.mobile_number} -> {self.property.name} [{self.status}]"


class TenantScheduledVisit(BaseModel):
    """
    Scheduled property walk-through and guided visit appointment.
    Can be booked by registered tenants or prospect leads.
    """

    class Status(models.TextChoices):
        SCHEDULED = "SCHEDULED", "Scheduled"
        COMPLETED = "COMPLETED", "Completed"
        CANCELLED = "CANCELLED", "Cancelled"
        NO_SHOW = "NO_SHOW", "No Show"

    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.CASCADE,
        related_name="scheduled_visits",
        db_index=True,
    )
    owner = models.ForeignKey(
        "owners.Owner",
        on_delete=models.CASCADE,
        related_name="property_scheduled_visits",
        db_index=True,
    )
    tenant = models.ForeignKey(
        Tenant,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="my_scheduled_visits",
        db_index=True,
    )
    visitor_name = models.CharField(max_length=120)
    visitor_phone = models.CharField(max_length=20, db_index=True)
    visit_date = models.DateField(db_index=True)
    time_slot = models.CharField(max_length=50)
    sharing_preference = models.CharField(max_length=50, blank=True, default="")
    ac_preference = models.CharField(max_length=20, blank=True, default="Non-AC")
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.SCHEDULED,
        db_index=True,
    )
    notes = models.TextField(blank=True, default="")
    admin_note = models.TextField(blank=True, default="")

    class Meta:
        app_label = "tenants"
        db_table = "tenant_scheduled_visits"
        ordering = ["visit_date", "-created_at"]
        indexes = [
            models.Index(fields=["owner", "status", "visit_date"]),
            models.Index(fields=["tenant", "status"]),
            models.Index(fields=["property", "visit_date"]),
        ]

    def __str__(self) -> str:
        return f"Visit: {self.visitor_name} ({self.visitor_phone}) @ {self.property.name} on {self.visit_date} [{self.status}]"


class TenantIssue(BaseModel):
    """
    Maintenance or hostel issue raised by a joined tenant to their hostel's owner.
    Strictly scoped to the tenant's joined Property and its Owner.
    """

    class Status(models.TextChoices):
        PENDING = "Pending", "Pending"
        IN_PROGRESS = "In Progress", "In Progress"
        COMPLETED = "Completed", "Completed"

    class Severity(models.TextChoices):
        HIGH = "High", "High"
        MEDIUM = "Medium", "Medium"
        LOW = "Low", "Low"

    tenant = models.ForeignKey(
        Tenant,
        on_delete=models.CASCADE,
        related_name="reported_issues",
        db_index=True,
    )
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.CASCADE,
        related_name="tenant_issues",
        db_index=True,
    )
    owner = models.ForeignKey(
        "owners.Owner",
        on_delete=models.CASCADE,
        related_name="received_issues",
        db_index=True,
    )
    title = models.CharField(max_length=160)
    description = models.TextField(blank=True, default="")
    category = models.CharField(max_length=50, default="Maintenance", db_index=True)
    severity = models.CharField(
        max_length=20,
        choices=Severity.choices,
        default=Severity.MEDIUM,
        db_index=True,
    )
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    room_number = models.CharField(max_length=60, blank=True, default="")
    floor = models.CharField(max_length=60, blank=True, default="")
    bed_number = models.CharField(max_length=60, blank=True, default="")
    image_url = models.TextField(
        blank=True,
        default="",
        help_text="Issue photo URL or base64 data URI",
    )
    owner_note = models.TextField(blank=True, default="")
    is_read = models.BooleanField(default=False, db_index=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        app_label = "tenants"
        db_table = "tenant_issues"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["owner", "status"]),
            models.Index(fields=["property", "status"]),
            models.Index(fields=["tenant", "status"]),
        ]

    def __str__(self) -> str:
        return f"Issue: {self.title} ({self.tenant.mobile_number} @ {self.property.name}) [{self.status}]"


class TenantStayRequest(BaseModel):
    """
    Stay request raised by a joined tenant to their hostel's owner:
    Room Change, Hostel Transfer, or Vacate Notice.
    """

    class RequestType(models.TextChoices):
        ROOM_CHANGE = "Room Change", "Room Change"
        HOSTEL_TRANSFER = "Hostel Transfer", "Hostel Transfer"
        VACATE_NOTICE = "Vacate Notice", "Vacate Notice"

    class Status(models.TextChoices):
        PENDING = "Pending", "Pending"
        APPROVED = "Approved", "Approved"
        REJECTED = "Rejected", "Rejected"

    tenant = models.ForeignKey(
        Tenant,
        on_delete=models.CASCADE,
        related_name="stay_requests",
        db_index=True,
    )
    property = models.ForeignKey(
        "properties.Property",
        on_delete=models.CASCADE,
        related_name="stay_requests",
        db_index=True,
    )
    owner = models.ForeignKey(
        "owners.Owner",
        on_delete=models.CASCADE,
        related_name="received_stay_requests",
        db_index=True,
    )
    request_type = models.CharField(
        max_length=40,
        choices=RequestType.choices,
        default=RequestType.ROOM_CHANGE,
        db_index=True,
    )
    target = models.CharField(max_length=200, blank=True, default="")
    reason = models.TextField(blank=True, default="")
    effective_date = models.CharField(max_length=60, blank=True, default="")
    room_number = models.CharField(max_length=60, blank=True, default="")
    floor = models.CharField(max_length=60, blank=True, default="")
    bed_number = models.CharField(max_length=60, blank=True, default="")
    status = models.CharField(
        max_length=20,
        choices=Status.choices,
        default=Status.PENDING,
        db_index=True,
    )
    admin_note = models.TextField(blank=True, default="")

    class Meta:
        app_label = "tenants"
        db_table = "tenant_stay_requests"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["owner", "status"]),
            models.Index(fields=["tenant", "status"]),
            models.Index(fields=["property", "status"]),
            models.Index(fields=["property", "status", "updated_at"]),
            models.Index(fields=["tenant", "status", "updated_at"]),
        ]

    def __str__(self) -> str:
        return f"StayRequest({self.request_type}): {self.tenant.mobile_number} @ {self.property.name} [{self.status}]"

