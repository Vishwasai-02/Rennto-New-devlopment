"""Serializers for Property aggregate root and nested floors/rooms."""
from __future__ import annotations

from rest_framework import serializers

from apps.owners.models import Owner
from apps.properties.models import BuildingRoom, Property
from apps.properties.room_serializers import (
    BatchDeleteRoomsSerializer,
    BatchUpdateRoomsSerializer,
    BuildingFloorSerializer,
    BuildingRoomSerializer,
    CreateRoomRequestSerializer,
    RoomBatchOperationSerializer,
    RoomResponseSerializer,
    UpdateRoomRequestSerializer,
)


class AddressSerializer(serializers.Serializer):
    addressLine1 = serializers.CharField(required=True, max_length=255)
    addressLine2 = serializers.CharField(required=False, allow_blank=True, default="", max_length=255)
    city = serializers.CharField(required=True, max_length=100)
    state = serializers.CharField(required=True, max_length=100)
    country = serializers.CharField(required=False, default="India", max_length=100)
    postalCode = serializers.CharField(required=True, max_length=20)


class LocationSerializer(serializers.Serializer):
    latitude = serializers.DecimalField(max_digits=9, decimal_places=6, required=False, allow_null=True)
    longitude = serializers.DecimalField(max_digits=9, decimal_places=6, required=False, allow_null=True)


class CreatePropertyRequestSerializer(serializers.Serializer):
    """
    Accepts property creation data from API specification or Mobile Owner registration flow.
    Supports:
    - Standard spec: name, propertyType, address, location
    - Mobile registration fields: propertyName, selectedStayType, stayCategory, location,
      selectedFacilities, basicRent, coverImage, galleryImages, totalFloorsInput, floors
    """
    name = serializers.CharField(required=False, max_length=200)
    propertyName = serializers.CharField(required=False, max_length=200)
    propertyType = serializers.CharField(required=False)
    stayType = serializers.CharField(required=False)
    selectedStayType = serializers.CharField(required=False)
    stayCategory = serializers.CharField(required=False, default="Boys")

    # Location & Address
    address = AddressSerializer(required=False)
    location = serializers.JSONField(required=False)
    locationName = serializers.CharField(required=False, allow_blank=True, default="")

    # Facilities & Pricing
    selectedFacilities = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    facilities = serializers.ListField(child=serializers.CharField(), required=False, default=list)
    basicRent = serializers.CharField(required=False, allow_blank=True, default="0")
    basic_rent = serializers.CharField(required=False, allow_blank=True, default="0")
    securityDeposit = serializers.CharField(required=False, allow_blank=True, default="0")
    security_deposit = serializers.CharField(required=False, allow_blank=True, default="0")
    deposit = serializers.CharField(required=False, allow_blank=True, default="0")
    depositAmount = serializers.CharField(required=False, allow_blank=True, default="0")
    deposit_amount = serializers.CharField(required=False, allow_blank=True, default="0")
    acExtraCharge = serializers.CharField(required=False, allow_blank=True, default="0")
    ac_extra_charge = serializers.CharField(required=False, allow_blank=True, default="0")
    acCharges = serializers.CharField(required=False, allow_blank=True, default="0")
    ac_charges = serializers.CharField(required=False, allow_blank=True, default="0")
    acCost = serializers.CharField(required=False, allow_blank=True, default="0")
    ac_cost = serializers.CharField(required=False, allow_blank=True, default="0")

    # Media
    coverImage = serializers.CharField(required=False, allow_blank=True, default="")
    galleryImages = serializers.ListField(child=serializers.CharField(), required=False, default=list)

    # Building Floors & Rooms
    totalFloorsInput = serializers.CharField(required=False, allow_blank=True, default="0")
    totalFloors = serializers.IntegerField(required=False, default=0)
    floors = serializers.ListField(required=False, default=list)
    is_mobile_verified = serializers.BooleanField(required=False, default=False)
    status = serializers.CharField(required=False, allow_blank=True)

    def validate(self, attrs):
        # Resolve property name
        resolved_name = (
            attrs.get("propertyName")
            or attrs.get("property_name")
            or (attrs.get("name") if attrs.get("name") != attrs.get("fullName") else None)
            or (attrs.get("name") if attrs.get("name") != attrs.get("ownerName") else None)
            or attrs.get("name")
        )
        if not resolved_name:
            raise serializers.ValidationError({"name": "Property name is required (field 'name' or 'propertyName')."})
        attrs["name"] = str(resolved_name).strip()

        # Resolve property type
        raw_type = attrs.get("propertyType") or attrs.get("selectedStayType") or attrs.get("stayType") or "HOSTEL"
        norm_type = str(raw_type).upper()
        if "COMMERCIAL" in norm_type:
            attrs["propertyType"] = Property.PropertyType.COMMERCIAL
        elif "APARTMENT" in norm_type:
            attrs["propertyType"] = Property.PropertyType.APARTMENT
        elif "PG" in norm_type:
            attrs["propertyType"] = Property.PropertyType.PG
        elif "RESIDENTIAL" in norm_type:
            attrs["propertyType"] = Property.PropertyType.RESIDENTIAL
        else:
            attrs["propertyType"] = Property.PropertyType.HOSTEL

        # Ensure address has sensible defaults if location string was passed instead of full address dict
        if not attrs.get("address"):
            loc_val = attrs.get("location")
            loc_str = loc_val if isinstance(loc_val, str) else (attrs.get("locationName") or "")
            attrs["address"] = {
                "addressLine1": loc_str or "Default Address",
                "city": loc_str.split(",")[-1].strip() if "," in loc_str else (loc_str or "Hyderabad"),
                "state": "Telangana",
                "country": "India",
                "postalCode": "500081",
            }

        return attrs


class UpdatePropertyRequestSerializer(serializers.Serializer):
    name = serializers.CharField(required=False, max_length=200)
    propertyType = serializers.ChoiceField(choices=Property.PropertyType.choices, required=False)
    address = AddressSerializer(required=False)
    location = LocationSerializer(required=False)
    basicRent = serializers.CharField(required=False)
    basic_rent = serializers.CharField(required=False)
    securityDeposit = serializers.CharField(required=False)
    security_deposit = serializers.CharField(required=False)
    deposit = serializers.CharField(required=False)
    depositAmount = serializers.CharField(required=False)
    acExtraCharge = serializers.CharField(required=False)
    ac_extra_charge = serializers.CharField(required=False)
    acCharges = serializers.CharField(required=False)
    acCost = serializers.CharField(required=False)
    facilities = serializers.ListField(child=serializers.CharField(), required=False)
    selectedFacilities = serializers.ListField(child=serializers.CharField(), required=False)
    floors = serializers.ListField(required=False)
    layout_data = serializers.ListField(required=False)
    totalFloors = serializers.IntegerField(required=False)


def build_property_serializer_context(properties: Any) -> dict:
    """Fetch active allotted tenants once for a page of properties to avoid N+1/full-table scans."""
    from django.db.models import Q
    from apps.tenants.models import Tenant

    prop_names = {
        str(getattr(p, "name", "") or "").strip()
        for p in properties
        if str(getattr(p, "name", "") or "").strip()
    }
    if not prop_names:
        return {"allotted_tenants": []}

    tenants = list(
        Tenant.objects.filter(is_deleted=False)
        .exclude(current_property_name="")
        .filter(Q(current_room__gt="") | Q(current_bed__gt=""))
    )
    return {"allotted_tenants": tenants}


class PropertyResponseSerializer(serializers.ModelSerializer):
    propertyCode = serializers.CharField(source="property_code", read_only=True)
    propertyType = serializers.CharField(source="property_type", read_only=True)
    stayType = serializers.CharField(source="stay_type", read_only=True)
    stayCategory = serializers.CharField(source="stay_category", read_only=True)
    ownerMobile = serializers.CharField(source="owner_id", read_only=True)
    ownerName = serializers.SerializerMethodField()
    ownerPhone = serializers.SerializerMethodField()
    ownerImage = serializers.SerializerMethodField()
    locationName = serializers.CharField(source="location_name", read_only=True)
    basicRent = serializers.DecimalField(source="basic_rent", max_digits=12, decimal_places=2, read_only=True)
    securityDeposit = serializers.DecimalField(source="security_deposit", max_digits=12, decimal_places=2, read_only=True)
    deposit = serializers.SerializerMethodField()
    depositAmount = serializers.SerializerMethodField()
    acExtraCharge = serializers.DecimalField(source="ac_extra_charge", max_digits=10, decimal_places=2, read_only=True)
    acCharges = serializers.SerializerMethodField()
    acCost = serializers.SerializerMethodField()
    facilities = serializers.JSONField(read_only=True)
    coverImage = serializers.CharField(source="cover_image", read_only=True)
    galleryImages = serializers.JSONField(source="gallery_images", read_only=True)
    totalFloors = serializers.IntegerField(source="total_floors", read_only=True)
    totalRooms = serializers.SerializerMethodField()
    floors = serializers.SerializerMethodField()
    address = serializers.SerializerMethodField()
    location = serializers.SerializerMethodField()
    createdAt = serializers.DateTimeField(source="created_at", read_only=True)
    updatedAt = serializers.DateTimeField(source="updated_at", read_only=True)

    class Meta:
        model = Property
        fields = [
            "id",
            "propertyCode",
            "ownerMobile",
            "ownerName",
            "ownerPhone",
            "ownerImage",
            "name",
            "propertyType",
            "stayType",
            "stayCategory",
            "status",
            "locationName",
            "basicRent",
            "securityDeposit",
            "deposit",
            "depositAmount",
            "acExtraCharge",
            "acCharges",
            "acCost",
            "facilities",
            "coverImage",
            "galleryImages",
            "totalFloors",
            "totalRooms",
            "floors",
            "address",
            "location",
            "createdAt",
            "updatedAt",
        ]

    def get_deposit(self, obj: Property) -> str:
        return f"{float(obj.security_deposit or 0.0):.2f}"

    def get_depositAmount(self, obj: Property) -> str:
        return f"{float(obj.security_deposit or 0.0):.2f}"

    def get_acCharges(self, obj: Property) -> str:
        return f"{float(obj.ac_extra_charge or 0.0):.2f}"

    def get_acCost(self, obj: Property) -> str:
        return f"{float(obj.ac_extra_charge or 0.0):.2f}"

    def get_ownerName(self, obj: Property) -> str:
        try:
            if hasattr(obj, "owner") and obj.owner and obj.owner.full_name:
                return obj.owner.full_name
        except Exception:
            pass
        if obj.owner_id:
            digits = "".join(filter(str.isdigit, str(obj.owner_id)))[-10:]
            owner = (
                Owner.objects.filter(mobile_number=obj.owner_id).first()
                or (Owner.objects.filter(mobile_number__endswith=digits).first() if digits else None)
            )
            if owner and owner.full_name:
                return owner.full_name
        return "Property Owner"

    def get_ownerPhone(self, obj: Property) -> str:
        try:
            if hasattr(obj, "owner") and obj.owner and obj.owner.mobile_number:
                return obj.owner.mobile_number
        except Exception:
            pass
        return obj.owner_id or ""

    def get_ownerImage(self, obj: Property) -> str:
        try:
            if hasattr(obj, "owner") and obj.owner and obj.owner.profile_image:
                return obj.owner.profile_image
        except Exception:
            pass
        return ""

    def get_totalRooms(self, obj: Property) -> int:
        if obj.layout_data and isinstance(obj.layout_data, list):
            count = sum(len(f.get("rooms", [])) for f in obj.layout_data if isinstance(f, dict))
            if count > 0:
                return count
        return sum(len(fl.floor_rooms.all()) for fl in obj.building_floors.all())

    def get_floors(self, obj: Property) -> list:
        approved_requests = []
        approved_tenant_locations = {}
        active_property_tenants = []
        try:
            from django.db.models import Q
            from apps.tenants.models import TenantJoiningRequest, Tenant
            if hasattr(obj, "_prefetched_approved_requests"):
                all_approved = list(obj._prefetched_approved_requests)
            else:
                all_approved = list(
                    TenantJoiningRequest.objects.filter(
                        property=obj,
                        status="Approved",
                    ).select_related("tenant").order_by("-updated_at", "-created_at")
                )
            # Deduplicate by tenant so only each tenant's MOST RECENT approved request is active
            seen_tenants = set()
            for req in all_approved:
                t_key = None
                t_phone = None
                if req.tenant and req.tenant.mobile_number:
                    t_phone = "".join(filter(str.isdigit, str(req.tenant.mobile_number)))[-10:]
                    t_key = f"phone_{t_phone}"
                elif req.tenant_id:
                    t_key = f"id_{req.tenant_id}"

                if t_key:
                    if t_key in seen_tenants:
                        continue
                    seen_tenants.add(t_key)

                approved_requests.append(req)
                if t_phone and req.room_number:
                    approved_tenant_locations[t_phone] = str(req.room_number).strip().lower()

            # Also query verified/active tenants from the Tenant table currently allotted to this property
            p_name = str(obj.name or "").strip().lower()
            if "allotted_tenants" in self.context:
                prop_tenants = self.context["allotted_tenants"]
            elif p_name:
                prop_tenants = Tenant.objects.filter(
                    is_deleted=False,
                ).exclude(current_property_name="").filter(
                    Q(current_room__gt="") | Q(current_bed__gt="")
                ).filter(
                    Q(current_property_name__iexact=p_name) | Q(current_property_name__icontains=p_name)
                )
            else:
                prop_tenants = []
            for t in prop_tenants:
                t_pname = str(t.current_property_name or "").strip().lower()
                if t_pname and (t_pname == p_name or t_pname in p_name or p_name in t_pname):
                    t_phone = "".join(filter(str.isdigit, str(t.mobile_number or "")))[-10:]
                    t_key = f"phone_{t_phone}" if t_phone else f"id_{t.id}"
                    if t_key not in seen_tenants and (t.current_room or t.current_bed):
                        active_property_tenants.append(t)
                        seen_tenants.add(t_key)
                        if t_phone and t.current_room:
                            approved_tenant_locations[t_phone] = str(t.current_room).strip().lower()
        except Exception:
            approved_requests = []
            approved_tenant_locations = {}
            active_property_tenants = []

        def build_room_tenants(f_num, f_name, r_no, raw_rm_tenants, price_val, room_ac="Non-AC", room_sharing="1 Sharing"):
            r_str = str(r_no).strip().lower()
            r_digits = "".join(filter(str.isdigit, r_str))
            f_str = str(f_num).strip().lower()
            f_name_str = str(f_name).strip().lower()

            matched = []
            for req in approved_requests:
                req_r = str(req.room_number or "").strip().lower()
                req_r_digits = "".join(filter(str.isdigit, req_r))
                req_f = str(req.floor or "").strip().lower()

                is_room_match = (req_r and req_r == r_str) or (req_r_digits and req_r_digits == r_digits)
                if not is_room_match:
                    continue

                is_floor_match = True
                if req_f:
                    req_f_digits = "".join(filter(str.isdigit, req_f))
                    f_digits = "".join(filter(str.isdigit, f_str))
                    f_name_digits = "".join(filter(str.isdigit, f_name_str))
                    is_floor_match = (
                        req_f == f_str
                        or req_f in f_name_str
                        or (f_name_str and f_name_str in req_f)
                        or (req_f_digits and req_f_digits in (f_digits, f_name_digits))
                    )
                elif r_digits and len(r_digits) >= 3:
                    lead_floor = r_digits[0]
                    if f_str and f_str != lead_floor and "".join(filter(str.isdigit, f_name_str)) != lead_floor:
                        is_floor_match = False

                if is_room_match and is_floor_match:
                    bed_digits = "".join(filter(str.isdigit, str(req.bed_number or "1")))
                    bed_num = int(bed_digits) if bed_digits else 1
                    t_name = req.tenant.full_name if (req.tenant and req.tenant.full_name) else "Tenant"
                    t_phone = req.tenant.mobile_number if (req.tenant and req.tenant.mobile_number) else ""
                    rent_val = float(req.monthly_rent) if req.monthly_rent else price_val
                    req_ac = "AC" if str(req.room_ac_type or room_ac or "").strip().upper() == "AC" else "Non-AC"
                    req_sharing = str(req.sharing or room_sharing or "1 Sharing").strip()
                    req_check_in_time = str(getattr(req, "check_in_time", "") or "").strip()
                    if not req_check_in_time and req.created_at:
                        from django.utils import timezone
                        local_dt = timezone.localtime(req.created_at) if timezone.is_aware(req.created_at) else req.created_at
                        req_check_in_time = local_dt.strftime("%I:%M %p")
                    matched.append({
                        "id": f"tenant-req-{req.id}",
                        "joiningRequestId": str(req.id),
                        "name": t_name,
                        "phone": t_phone,
                        "bed": bed_num,
                        "rent": f"₹{rent_val:.0f}",
                        "checkIn": req.check_in_date.strftime("%Y-%m-%d") if req.check_in_date else "",
                        "checkInTime": req_check_in_time,
                        "roomAcType": req_ac,
                        "isAc": req_ac == "AC",
                        "sharing": req_sharing,
                        "aadharId": req.aadhaar_number or "",
                        "aadhaarFrontImage": req.aadhaar_front_image or "",
                        "aadhaarBackImage": req.aadhaar_back_image or "",
                        "idUri": req.aadhaar_front_image or req.aadhaar_back_image or "",
                        "idProofStatus": req.id_proof_status or "",
                        "paidAmount": f"{float(req.paid_amount or 0):.2f}",
                        "paymentStatus": req.payment_status or "",
                        "paymentType": req.payment_type or "",
                        "vacatedDate": getattr(req, "vacated_date", "") or "",
                        "vacatedTime": getattr(req, "vacated_time", "") or "",
                        "floor": f_num,
                        "roomno": r_no,
                        "status": "Active",
                    })

            for t in active_property_tenants:
                t_r = str(t.current_room or "").strip().lower()
                t_r_digits = "".join(filter(str.isdigit, t_r))
                is_room_match = (t_r and t_r == r_str) or (t_r_digits and t_r_digits == r_digits)
                if not is_room_match:
                    continue

                bed_digits = "".join(filter(str.isdigit, str(t.current_bed or "1")))
                bed_num = int(bed_digits) if bed_digits else 1
                t_name = t.full_name or "Tenant"
                t_phone = t.mobile_number or ""
                latest_req = (
                    TenantJoiningRequest.all_objects.filter(tenant=t, property=obj)
                    .order_by("-updated_at", "-created_at")
                    .first()
                )
                req_ac = "AC" if str((latest_req.room_ac_type if latest_req else "") or room_ac or "").strip().upper() == "AC" else "Non-AC"
                req_sharing = str((latest_req.sharing if latest_req else "") or room_sharing or "1 Sharing").strip()
                req_check_in_time = str(getattr(latest_req, "check_in_time", "") or "").strip() if latest_req else ""
                if not req_check_in_time and latest_req and latest_req.created_at:
                    from django.utils import timezone
                    local_dt = timezone.localtime(latest_req.created_at) if timezone.is_aware(latest_req.created_at) else latest_req.created_at
                    req_check_in_time = local_dt.strftime("%I:%M %p")
                matched.append({
                    "id": f"tenant-db-{t.id}",
                    "joiningRequestId": str(latest_req.id) if latest_req else "",
                    "name": t_name,
                    "phone": t_phone,
                    "bed": bed_num,
                    "rent": f"₹{price_val:.0f}",
                    "checkIn": latest_req.check_in_date.strftime("%Y-%m-%d") if (latest_req and latest_req.check_in_date) else "",
                    "checkInTime": req_check_in_time,
                    "roomAcType": req_ac,
                    "isAc": req_ac == "AC",
                    "sharing": req_sharing,
                    "aadharId": t.aadhaar_number or (latest_req.aadhaar_number if latest_req else "") or "",
                    "aadhaarFrontImage": (latest_req.aadhaar_front_image if latest_req else "") or "",
                    "aadhaarBackImage": (latest_req.aadhaar_back_image if latest_req else "") or "",
                    "idUri": (latest_req.aadhaar_front_image or latest_req.aadhaar_back_image) if latest_req else "",
                    "idProofStatus": (latest_req.id_proof_status if latest_req else "") or "",
                    "floor": f_num,
                    "roomno": r_no,
                    "status": "Active",
                })

            raw_list = raw_rm_tenants if isinstance(raw_rm_tenants, list) else []
            existing_tenants = []
            for e in raw_list:
                if not isinstance(e, dict):
                    continue
                e_copy = dict(e)
                raw_ph = e_copy.get("phone") or e_copy.get("mobile") or e_copy.get("mobile_number") or ""
                e_phone = "".join(filter(str.isdigit, str(raw_ph)))[-10:]
                if e_phone and not e_copy.get("phone"):
                    e_copy["phone"] = e_phone
                # If this tenant has been re-allotted to a different room via approved request, do not keep in old room
                if e_phone and e_phone in approved_tenant_locations:
                    dest_r = approved_tenant_locations[e_phone]
                    dest_digits = "".join(filter(str.isdigit, dest_r))
                    if dest_r != r_str and (not r_digits or dest_digits != r_digits):
                        continue
                existing_tenants.append(e_copy)

            combined_tenants = list(existing_tenants)
            for m in matched:
                m_last10 = m["phone"][-10:] if m.get("phone") else ""
                if not any(
                    str(e.get("phone") or e.get("mobile") or e.get("mobile_number") or "").endswith(m_last10) if m_last10 else False
                    for e in combined_tenants
                ):
                    combined_tenants.append(m)
            return combined_tenants

        if obj.layout_data and len(obj.layout_data) > 0:
            normalized_floors = []
            for f_idx, fl in enumerate(obj.layout_data):
                if not isinstance(fl, dict):
                    continue
                f_name = fl.get("name") or fl.get("floorName") or fl.get("label") or f"Floor {f_idx + 1}"
                f_num = fl.get("floorNumber") or fl.get("floorNo", f_idx + 1)
                rooms_data = []
                for r_idx, rm in enumerate(fl.get("rooms", [])):
                    if not isinstance(rm, dict):
                        continue
                    r_no = rm.get("roomNumber") or rm.get("roomNo") or rm.get("number") or f"{f_idx + 1}0{r_idx + 1}"
                    raw_bed = rm.get("bedCount")
                    if raw_bed is None and isinstance(rm.get("beds"), list):
                        raw_bed = len(rm.get("beds"))
                    elif raw_bed is None and not isinstance(rm.get("beds"), list):
                        raw_bed = rm.get("beds")
                    try:
                        raw_bed_num = int(raw_bed)
                    except (ValueError, TypeError):
                        raw_bed_num = 0

                    raw_sharing = str(rm.get("sharingType") or rm.get("sharing") or "").strip()
                    sharing_digits = "".join(filter(str.isdigit, raw_sharing))
                    if raw_sharing:
                        sharing = f"{raw_sharing} Sharing" if raw_sharing.isdigit() else raw_sharing
                    elif raw_bed_num > 0:
                        sharing = f"{raw_bed_num} Sharing"
                    else:
                        sharing = "1 Sharing"

                    sharing_digits = "".join(filter(str.isdigit, str(sharing)))
                    sharing_count = int(sharing_digits) if sharing_digits else (raw_bed_num or 1)
                    if raw_bed_num <= 0:
                        raw_bed_num = 1

                    # AC Type details (default: Non AC)
                    raw_ac = rm.get("acType") or rm.get("ac_type")
                    raw_is_ac = rm.get("isAc") or rm.get("is_ac")
                    is_ac = bool(
                        raw_is_ac is True
                        or str(raw_ac).strip().upper() == "AC"
                        or str(raw_is_ac).strip().lower() in ("true", "1")
                    )
                    ac_type = "AC" if is_ac else "Non AC"

                    raw_price = rm.get("price") or rm.get("rent")
                    ac_extra = float(obj.ac_extra_charge or 0.0)
                    base_rent = float(obj.basic_rent or 0.0)
                    if raw_price is not None and float(raw_price) > 0:
                        price_val = float(raw_price)
                    else:
                        price_val = (base_rent + ac_extra) if is_ac else base_rent

                    room_tenants = build_room_tenants(f_num, f_name, r_no, rm.get("tenants"), price_val, room_ac="AC" if is_ac else "Non-AC", room_sharing=sharing)

                    max_occupant_bed = 0
                    for t in room_tenants:
                        b_val = t.get("bed") or t.get("bedNumber") or t.get("bedNo") or 0
                        try:
                            b_num = int("".join(filter(str.isdigit, str(b_val))))
                            if b_num > max_occupant_bed:
                                max_occupant_bed = b_num
                        except (ValueError, TypeError):
                            pass

                    final_beds = max(raw_bed_num, sharing_count, len(room_tenants), max_occupant_bed, 1)
                    beds_list = [f"Bed {b + 1}" for b in range(final_beds)]

                    occupied_count = len(room_tenants)
                    vacant_count = max(0, final_beds - occupied_count)
                    rooms_data.append({
                        "id": str(rm.get("id") or f"room-{r_no}-{r_idx}"),
                        "number": str(r_no),
                        "roomNumber": str(r_no),
                        "roomNo": str(r_no),
                        "sharing": sharing,
                        "sharingType": sharing,
                        "bedCount": final_beds,
                        "beds": beds_list,
                        "acType": ac_type,
                        "isAc": is_ac,
                        "price": price_val,
                        "rent": price_val,
                        "tenants": room_tenants,
                        "occupiedBeds": occupied_count,
                        "vacantBeds": vacant_count,
                    })
                normalized_floors.append({
                    "id": str(fl.get("id") or f"floor-{f_idx + 1}"),
                    "name": f_name,
                    "floorName": f_name,
                    "floorNumber": f_num,
                    "rooms": rooms_data,
                })
            return normalized_floors

        floors_data = []
        for fl in obj.building_floors.all():
            rooms_data = []
            for rm in fl.floor_rooms.all():
                bed_count = rm.bed_count or 1
                base_rent = float(obj.basic_rent or 0.0)
                ac_extra = float(obj.ac_extra_charge or 0.0)
                if rm.rent is not None and float(rm.rent) > 0:
                    price_val = float(rm.rent)
                else:
                    price_val = (base_rent + ac_extra) if rm.is_ac else base_rent

                room_tenants = build_room_tenants(fl.floor_number, fl.name, rm.number, None, price_val, room_ac="AC" if rm.is_ac else "Non-AC", room_sharing=rm.sharing or "1 Sharing")
                final_beds = max(bed_count, len(room_tenants))
                beds_list = [f"Bed {b + 1}" for b in range(max(1, final_beds))]

                occupied_count = len(room_tenants)
                vacant_count = max(0, final_beds - occupied_count)
                rooms_data.append({
                    "id": str(rm.id),
                    "number": rm.number,
                    "roomNumber": rm.number,
                    "roomNo": rm.number,
                    "sharing": rm.sharing,
                    "sharingType": rm.sharing,
                    "bedCount": final_beds,
                    "beds": beds_list,
                    "acType": rm.ac_type,
                    "isAc": rm.is_ac,
                    "price": price_val,
                    "rent": price_val,
                    "tenants": room_tenants,
                    "occupiedBeds": occupied_count,
                    "vacantBeds": vacant_count,
                })
            floors_data.append({
                "id": str(fl.id),
                "name": fl.name,
                "floorName": fl.name,
                "floorNumber": fl.floor_number,
                "rooms": rooms_data,
            })
        return floors_data

    def get_address(self, obj: Property) -> dict:
        return {
            "addressLine1": obj.address_line1,
            "addressLine2": obj.address_line2,
            "city": obj.city,
            "state": obj.state,
            "country": obj.country,
            "postalCode": obj.postal_code,
        }

    def get_location(self, obj: Property) -> dict:
        return {
            "latitude": float(obj.latitude) if obj.latitude is not None else None,
            "longitude": float(obj.longitude) if obj.longitude is not None else None,
        }


__all__ = [
    "AddressSerializer",
    "LocationSerializer",
    "CreatePropertyRequestSerializer",
    "UpdatePropertyRequestSerializer",
    "PropertyResponseSerializer",
    "BuildingFloorSerializer",
    "BuildingRoomSerializer",
    "RoomResponseSerializer",
    "CreateRoomRequestSerializer",
    "UpdateRoomRequestSerializer",
    "BatchUpdateRoomsSerializer",
    "BatchDeleteRoomsSerializer",
    "RoomBatchOperationSerializer",
]

