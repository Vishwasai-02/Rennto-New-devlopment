"""Property, Floor, and Room models supporting every field from frontend registration."""
from __future__ import annotations

from django.db import models
from shared.base_model import BaseModel


class Property(BaseModel):
    """
    Property aggregate root storing all stay details, facilities, media, and layout.
    """

    class PropertyType(models.TextChoices):
        HOSTEL = "HOSTEL", "Hostel"
        APARTMENT = "APARTMENT", "Apartment"
        COMMERCIAL = "COMMERCIAL", "Commercial Space"
        PG = "PG", "PG"
        RESIDENTIAL = "RESIDENTIAL", "Residential"

    class Status(models.TextChoices):
        UNDER_REVIEW = "UNDER_REVIEW", "Under Review"
        DRAFT = "DRAFT", "Draft"
        SUBMITTED = "SUBMITTED", "Submitted"
        VERIFIED = "VERIFIED", "Verified"
        REJECTED = "REJECTED", "Rejected"
        ACTIVE = "ACTIVE", "Active"
        INACTIVE = "INACTIVE", "Inactive"

    property_code = models.CharField(
        max_length=32,
        unique=True,
        db_index=True,
        editable=False,
        help_text="Human-readable unique code (e.g. PRP-2026-000123)",
    )
    owner = models.ForeignKey(
        "owners.Owner",
        to_field="mobile_number",
        on_delete=models.PROTECT,
        related_name="properties",
        db_index=True,
        help_text="Foreign key to Owner primary mobile_number",
    )
    name = models.CharField(max_length=200, db_index=True)
    stay_type = models.CharField(
        max_length=50,
        default="Hostel",
        help_text="Hostel, Apartment, Commercial Space",
    )
    stay_category = models.CharField(
        max_length=50,
        blank=True,
        default="Boys",
        help_text="Boys, Girls, Coliving, 1 BHK, 2 BHK, etc.",
    )
    property_type = models.CharField(
        max_length=30,
        choices=PropertyType.choices,
        default=PropertyType.HOSTEL,
        db_index=True,
    )
    status = models.CharField(
        max_length=30,
        choices=Status.choices,
        default=Status.UNDER_REVIEW,
        db_index=True,
    )

    # Location / Address fields
    location_name = models.CharField(
        max_length=255,
        blank=True,
        default="",
        help_text="Location string from frontend (e.g. Madhapur, Hyderabad)",
    )
    address_line1 = models.CharField(max_length=255, blank=True, default="")
    address_line2 = models.CharField(max_length=255, blank=True, default="")
    city = models.CharField(max_length=100, blank=True, default="", db_index=True)
    state = models.CharField(max_length=100, blank=True, default="")
    country = models.CharField(max_length=100, default="India")
    postal_code = models.CharField(max_length=20, blank=True, default="")

    # Pricing & Facilities
    basic_rent = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0.00,
        help_text="Basic Rent / Basic Property Amount in INR",
    )
    security_deposit = models.DecimalField(
        max_digits=12,
        decimal_places=2,
        default=0.00,
        help_text="Deposit / Security Deposit Amount in INR",
    )
    ac_extra_charge = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        default=0.00,
        help_text="Dynamic extra charge per month when AC is selected in INR",
    )
    facilities = models.JSONField(
        default=list,
        blank=True,
        help_text="List of facilities: ['WiFi', 'Mess', 'Laundry', ...]",
    )

    # Media
    cover_image = models.TextField(
        blank=True,
        default="",
        help_text="Cover thumbnail image URL or base64 data",
    )
    gallery_images = models.JSONField(
        default=list,
        blank=True,
        help_text="Array of image URLs (up to 30)",
    )

    # Building Structure
    total_floors = models.PositiveIntegerField(default=0)
    layout_data = models.JSONField(
        default=list,
        blank=True,
        help_text="Raw structured floors and rooms layout JSON",
    )

    # Geolocation fields
    latitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)
    longitude = models.DecimalField(max_digits=9, decimal_places=6, null=True, blank=True)

    class Meta:
        app_label = "properties"
        db_table = "properties"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["owner", "status"]),
            models.Index(fields=["city"]),
            models.Index(fields=["property_type"]),
        ]
        constraints = [
            models.UniqueConstraint(
                fields=["property_code"],
                name="unique_property_code",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.name} ({self.property_code}) - Owner: {self.owner_id}"


class BuildingFloor(BaseModel):
    """Floor belonging to a Property."""

    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name="building_floors",
        db_index=True,
    )
    name = models.CharField(max_length=100, help_text="Ground Floor, 1st Floor, etc.")
    floor_number = models.PositiveIntegerField(default=0)

    class Meta:
        app_label = "properties"
        db_table = "property_floors"
        ordering = ["floor_number"]
        indexes = [
            models.Index(fields=["property", "floor_number"]),
        ]

    def __str__(self) -> str:
        return f"{self.name} of {self.property.name}"


class BuildingRoom(BaseModel):
    """Room on a BuildingFloor supporting room number, bed count/sharing, and AC type."""

    class ACType(models.TextChoices):
        AC = "AC", "AC"
        NON_AC = "Non AC", "Non AC"

    floor = models.ForeignKey(
        BuildingFloor,
        on_delete=models.CASCADE,
        related_name="floor_rooms",
        db_index=True,
    )
    number = models.CharField(max_length=50, help_text="Room 101, 102, etc.")
    sharing = models.CharField(max_length=50, default="1 Sharing", help_text="1 Sharing, 2 Sharing, etc.")
    bed_count = models.PositiveIntegerField(
        default=1,
        help_text="Number of beds / sharing capacity in room",
    )
    ac_type = models.CharField(
        max_length=20,
        choices=ACType.choices,
        default=ACType.NON_AC,
        db_index=True,
        help_text="AC or Non AC (default: Non AC)",
    )
    is_ac = models.BooleanField(
        default=False,
        db_index=True,
        help_text="True if AC, False if Non AC",
    )
    rent = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)

    class Meta:
        app_label = "properties"
        db_table = "property_rooms"
        ordering = ["number"]
        indexes = [
            models.Index(fields=["floor", "number"]),
        ]

    def save(self, *args, **kwargs):
        # Normalize and synchronize ac_type and is_ac
        norm_ac = str(self.ac_type or "").strip().upper()
        if norm_ac in ("AC", "TRUE", "1") or self.is_ac:
            self.ac_type = self.ACType.AC
            self.is_ac = True
        else:
            self.ac_type = self.ACType.NON_AC
            self.is_ac = False

        # Synchronize bed_count and sharing label
        if not self.bed_count or self.bed_count < 1:
            digits = "".join(filter(str.isdigit, str(self.sharing or "")))
            self.bed_count = max(1, int(digits)) if digits else 1
        if not self.sharing or (self.sharing == "1 Sharing" and self.bed_count != 1):
            self.sharing = f"{self.bed_count} Sharing"

        super().save(*args, **kwargs)

    def __str__(self) -> str:
        return f"Room {self.number} ({self.sharing}, {self.ac_type}) - {self.floor.name}"


class PropertyAnnouncement(BaseModel):
    """Announcement posted by an owner for residents of a property."""

    property = models.ForeignKey(
        Property,
        on_delete=models.CASCADE,
        related_name="announcements",
        db_index=True,
    )
    owner = models.ForeignKey(
        "owners.Owner",
        to_field="mobile_number",
        on_delete=models.CASCADE,
        related_name="announcements",
        db_index=True,
    )
    title = models.CharField(max_length=200)
    message = models.TextField()
    category = models.CharField(max_length=50, default="General Update")
    target_audience = models.CharField(max_length=120, default="All Tenants")
    recipient_count = models.PositiveIntegerField(default=0)

    class Meta:
        app_label = "properties"
        db_table = "property_announcements"
        ordering = ["-created_at"]
        indexes = [
            models.Index(fields=["property", "created_at"]),
            models.Index(fields=["owner", "created_at"]),
        ]

    def __str__(self) -> str:
        return f"Announcement: {self.title} ({self.property.name})"
