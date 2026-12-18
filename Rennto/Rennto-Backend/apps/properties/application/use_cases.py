"""Application use cases and services for Property aggregate."""
from __future__ import annotations

import random
from typing import Any, Dict
from django.db import transaction
from django.db.models import QuerySet

from apps.identity.infrastructure.repositories import OutboxRepository
from apps.owners.repositories import OwnerRepository
from apps.properties.domain.events import PropertyCreated, PropertyDeleted, PropertyUpdated
from apps.properties.domain.facilities import has_ac_facility, resolve_ac_extra_charge
from apps.properties.models import Property
from apps.properties.infrastructure.repositories import PropertyRepository
from shared.exceptions import (
    BusinessRuleViolationError,
    ResourceNotFoundError,
    ValidationError,
)
from shared.id_generator import generate_unique_property_code


CURATED_HOSTEL_COVERS = [
    "https://images.unsplash.com/photo-1555854877-bab0e564b8d5?auto=format&fit=crop&w=1000&q=80",
    "https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?auto=format&fit=crop&w=1000&q=80",
    "https://images.unsplash.com/photo-1583847268964-b28dc8f51f92?auto=format&fit=crop&w=1000&q=80",
    "https://images.unsplash.com/photo-1522771739844-6a9f6d5f14af?auto=format&fit=crop&w=1000&q=80",
]


def create_property_use_case(owner_mobile: str, data: Dict[str, Any]) -> Property:
    """
    Create a new Property under an owner:
    - Generates unique human-readable property_code (PRP-2026-000123) with safe collision retries.
    - Attaches to Owner via mobile_number foreign key.
    - Parses all fields from frontend registration: stay type, category, location, facilities, rent, media, floors, rooms.
    - Records PropertyCreated domain event in outbox.
    """
    owner = OwnerRepository.get_by_mobile(owner_mobile)
    if not owner:
        raise ResourceNotFoundError(message=f"Owner profile for mobile '{owner_mobile}' not found.")

    name = (
        data.get("propertyName")
        or data.get("property_name")
        or (data.get("name") if data.get("name") != owner.full_name else None)
        or f"{owner.full_name}'s Stay"
    )
    stay_type = data.get("stayType") or data.get("selectedStayType") or "Hostel"

    raw_prop_type = (data.get("propertyType") or data.get("property_type") or stay_type).upper()
    if "COMMERCIAL" in raw_prop_type:
        property_type = Property.PropertyType.COMMERCIAL
    elif "APARTMENT" in raw_prop_type:
        property_type = Property.PropertyType.APARTMENT
    elif "PG" in raw_prop_type:
        property_type = Property.PropertyType.PG
    elif "RESIDENTIAL" in raw_prop_type:
        property_type = Property.PropertyType.RESIDENTIAL
    else:
        property_type = Property.PropertyType.HOSTEL

    address = data.get("address", {}) if isinstance(data.get("address"), dict) else {}
    location_obj = data.get("location", {}) if isinstance(data.get("location"), dict) else {}
    location_str = data.get("location") if isinstance(data.get("location"), str) else data.get("locationName", "")

    stay_category = data.get("stayCategory") or data.get("stay_category", "Boys")
    facilities = data.get("selectedFacilities") or data.get("facilities", [])
    try:
        basic_rent = float(data.get("basicRent") or data.get("basic_rent") or 0.0)
    except (ValueError, TypeError):
        basic_rent = 0.0

    raw_deposit = (
        data.get("securityDeposit")
        or data.get("security_deposit")
        or data.get("deposit")
        or data.get("depositAmount")
        or data.get("deposit_amount")
        or 0.0
    )
    try:
        security_deposit = max(0.0, float(raw_deposit))
    except (ValueError, TypeError):
        security_deposit = 0.0

    raw_ac_charge = (
        data.get("acExtraCharge")
        or data.get("ac_extra_charge")
        or data.get("acCharges")
        or data.get("ac_charges")
        or data.get("acCost")
        or data.get("ac_cost")
        or 0.0
    )
    ac_extra_charge = resolve_ac_extra_charge(facilities, raw_ac_charge)

    cover_image = data.get("coverImage") or data.get("cover_image", "")
    gallery_images = data.get("galleryImages") or data.get("gallery_images", [])
    if not isinstance(gallery_images, list):
        gallery_images = []
    gallery_images = [
        str(img).strip()
        for img in gallery_images
        if isinstance(img, str) and str(img).strip()
    ]

    if not cover_image:
        cover_image = gallery_images[0] if gallery_images else random.choice(CURATED_HOSTEL_COVERS)

    if not gallery_images:
        gallery_images = [cover_image] if cover_image else CURATED_HOSTEL_COVERS

    layout_data = data.get("floors") or data.get("layout_data", [])
    try:
        total_floors = int(data.get("totalFloorsInput") or data.get("total_floors") or len(layout_data) or 0)
    except (ValueError, TypeError):
        total_floors = len(layout_data)

    prop_code_req = data.get("propertyCode") or data.get("property_code")
    existing_prop = None
    if prop_code_req:
        existing_prop = Property.objects.filter(owner=owner, property_code=prop_code_req).first()
    elif data.get("propertyName") and Property.objects.filter(owner=owner, name=data.get("propertyName")).exists():
        existing_prop = Property.objects.filter(owner=owner, name=data.get("propertyName")).first()
    elif data.get("name") and Property.objects.filter(owner=owner, name=data.get("name")).exists():
        existing_prop = Property.objects.filter(owner=owner, name=data.get("name")).first()

    default_status = Property.Status.ACTIVE if data.get("is_mobile_verified") or data.get("is_registered") else Property.Status.DRAFT
    chosen_status = data.get("status") or default_status

    if existing_prop:
        update_dict = {
            "name": name,
            "stay_type": stay_type,
            "stay_category": stay_category,
            "property_type": property_type,
            "status": chosen_status,
            "location_name": location_str,
            "address_line1": address.get("address_line1") or address.get("addressLine1", ""),
            "city": address.get("city", ""),
            "basic_rent": basic_rent,
            "security_deposit": security_deposit,
            "ac_extra_charge": ac_extra_charge,
            "facilities": facilities,
            "cover_image": cover_image,
            "gallery_images": gallery_images,
            "total_floors": total_floors,
            "layout_data": layout_data,
        }
        with transaction.atomic():
            updated_property = PropertyRepository.update_property(existing_prop, update_dict)
        from apps.core.cache_utils import bump_owner_cache_version
        bump_owner_cache_version(getattr(owner, "user_id", None))
        return updated_property

    with transaction.atomic():
        property_code = generate_unique_property_code(
            model_cls=Property,
            owner_phone=owner_mobile,
            property_type=property_type,
            stay_type=stay_type,
            prefix="PRP",
        )

        property_obj = PropertyRepository.create_property(
            owner=owner,
            property_code=property_code,
            name=name,
            property_type=property_type,
            stay_type=stay_type,
            stay_category=stay_category,
            status=chosen_status,
            location_name=location_str,
            address=address,
            location=location_obj,
            basic_rent=basic_rent,
            security_deposit=security_deposit,
            ac_extra_charge=ac_extra_charge,
            facilities=facilities,
            cover_image=cover_image,
            gallery_images=gallery_images,
            total_floors=total_floors,
            layout_data=layout_data,
        )

        event = PropertyCreated(
            property_id=str(property_obj.id),
            property_code=property_obj.property_code,
            owner_mobile=owner_mobile,
            name=property_obj.name,
            property_type=property_obj.property_type,
        )
        OutboxRepository.record_event(
            event_name="PropertyCreated",
            aggregate_type="Property",
            aggregate_id=str(property_obj.id),
            payload=event.to_dict(),
        )

    from apps.core.cache_utils import bump_owner_cache_version
    bump_owner_cache_version(getattr(owner, "user_id", None))
    return property_obj


def get_property_by_id_use_case(owner_mobile: str, property_id: str) -> Property:
    """Fetch property with strict resource ownership enforcement."""
    property_obj = PropertyRepository.get_by_id(property_id=property_id, owner_mobile=owner_mobile)
    if not property_obj:
        raise ResourceNotFoundError(
            message="Property not found or you do not have permission to access it."
        )
    return property_obj


def update_property_use_case(
    owner_mobile: str,
    property_id: str,
    data: Dict[str, Any],
) -> Property:
    """Update property details with resource ownership verification."""
    property_obj = get_property_by_id_use_case(owner_mobile, property_id)

    update_dict = {}
    if "name" in data:
        update_dict["name"] = data["name"]
    if "propertyType" in data or "property_type" in data:
        p_type = data.get("propertyType") or data.get("property_type")
        update_dict["property_type"] = p_type.upper()

    address = data.get("address")
    if isinstance(address, dict):
        if "addressLine1" in address:
            update_dict["address_line1"] = address["addressLine1"]
        if "addressLine2" in address:
            update_dict["address_line2"] = address["addressLine2"]
        if "city" in address:
            update_dict["city"] = address["city"]
        if "state" in address:
            update_dict["state"] = address["state"]
        if "country" in address:
            update_dict["country"] = address["country"]
        if "postalCode" in address:
            update_dict["postal_code"] = address["postalCode"]

    location = data.get("location")
    if isinstance(location, dict):
        if "latitude" in location:
            update_dict["latitude"] = location["latitude"]
        if "longitude" in location:
            update_dict["longitude"] = location["longitude"]

    if "floors" in data or "layout_data" in data:
        f_data = data.get("floors") or data.get("layout_data", [])
        update_dict["layout_data"] = f_data
        update_dict["total_floors"] = int(data.get("totalFloors") or len(f_data))

    if "basicRent" in data or "basic_rent" in data:
        try:
            update_dict["basic_rent"] = float(data.get("basicRent") or data.get("basic_rent") or 0.0)
        except (ValueError, TypeError):
            pass

    if "facilities" in data or "selectedFacilities" in data:
        new_facilities = data.get("selectedFacilities") or data.get("facilities") or []
        update_dict["facilities"] = new_facilities
    else:
        new_facilities = property_obj.facilities

    if "securityDeposit" in data or "security_deposit" in data or "deposit" in data or "depositAmount" in data:
        try:
            raw_dep = (
                data.get("securityDeposit")
                or data.get("security_deposit")
                or data.get("deposit")
                or data.get("depositAmount")
            )
            update_dict["security_deposit"] = max(0.0, float(raw_dep))
        except (ValueError, TypeError):
            pass

    if any(k in data for k in ("acExtraCharge", "ac_extra_charge", "acCharges", "ac_charges", "acCost")):
        raw_ac = (
            data.get("acExtraCharge")
            or data.get("ac_extra_charge")
            or data.get("acCharges")
            or data.get("ac_charges")
            or data.get("acCost")
        )
        update_dict["ac_extra_charge"] = resolve_ac_extra_charge(new_facilities, raw_ac)
    elif "facilities" in update_dict and not has_ac_facility(new_facilities):
        update_dict["ac_extra_charge"] = 0.0

    if "galleryImages" in data or "gallery_images" in data:
        raw_gallery = data.get("galleryImages") if "galleryImages" in data else data.get("gallery_images")
        if isinstance(raw_gallery, list):
            cleaned_gallery = [
                str(img).strip() for img in raw_gallery if isinstance(img, str) and str(img).strip()
            ]
            update_dict["gallery_images"] = cleaned_gallery
            if "coverImage" not in data and "cover_image" not in data:
                update_dict["cover_image"] = cleaned_gallery[0] if cleaned_gallery else ""

    if "coverImage" in data or "cover_image" in data:
        raw_cover = data.get("coverImage") if "coverImage" in data else data.get("cover_image")
        update_dict["cover_image"] = str(raw_cover or "").strip()

    with transaction.atomic():
        updated_property = PropertyRepository.update_property(property_obj, update_dict)
        event = PropertyUpdated(
            property_id=str(updated_property.id),
            property_code=updated_property.property_code,
            owner_mobile=owner_mobile,
        )
        OutboxRepository.record_event(
            event_name="PropertyUpdated",
            aggregate_type="Property",
            aggregate_id=str(updated_property.id),
            payload=event.to_dict(),
        )

    from apps.core.cache_utils import bump_owner_cache_version
    bump_owner_cache_version(getattr(getattr(updated_property, "owner", None), "user_id", None))
    return updated_property


def delete_property_use_case(owner_mobile: str, property_id: str) -> Dict[str, Any]:
    """Delete property with resource ownership and status invariants."""
    property_obj = get_property_by_id_use_case(owner_mobile, property_id)

    if property_obj.status != Property.Status.DRAFT:
        raise BusinessRuleViolationError(
            message=f"Cannot delete property with status '{property_obj.status}'. Only DRAFT properties can be deleted."
        )

    with transaction.atomic():
        PropertyRepository.delete(property_obj)
        event = PropertyDeleted(
            property_id=str(property_obj.id),
            property_code=property_obj.property_code,
            owner_mobile=owner_mobile,
        )
        OutboxRepository.record_event(
            event_name="PropertyDeleted",
            aggregate_type="Property",
            aggregate_id=str(property_obj.id),
            payload=event.to_dict(),
        )

    from apps.core.cache_utils import bump_owner_cache_version
    bump_owner_cache_version(getattr(getattr(property_obj, "owner", None), "user_id", None))
    return {"message": "Property deleted successfully."}


def list_owner_properties_use_case(
    owner_mobile: str,
    status: str | None = None,
    property_type: str | None = None,
    city: str | None = None,
    sort_by: str = "created_at",
    order: str = "desc",
) -> QuerySet[Property]:
    """Retrieve filtered, sorted queryset of properties owned by mobile number."""
    return PropertyRepository.list_by_owner(
        owner_mobile=owner_mobile,
        status=status,
        property_type=property_type,
        city=city,
        sort_by=sort_by,
        order=order,
    )

