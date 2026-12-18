"""API views for Owner profile, property listings, and joining request management."""
from __future__ import annotations

import json
import uuid
from django.db.models import Q
from drf_spectacular.utils import OpenApiParameter, extend_schema
from rest_framework import status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.identity.permissions import IsOwner
from apps.owners.models import Owner
from apps.owners.repositories import OwnerRepository
from apps.owners.serializers import (
    OwnerProfileSerializer,
    UpdateOwnerProfileSerializer,
)
from apps.owners.services import (
    get_owner_profile_use_case,
    update_owner_profile_use_case,
)
from apps.owners.application.tenant_details import (
    get_owner_tenant_details_use_case,
    record_owner_tenant_vacate_use_case,
)
from apps.properties.models import Property
from apps.properties.infrastructure.repositories import PropertyRepository
from apps.properties.interfaces.serializers import PropertyResponseSerializer
from apps.properties.application.use_cases import list_owner_properties_use_case
from apps.properties.application.announcements import (
    create_owner_announcement_use_case,
    delete_owner_announcement_use_case,
    list_owner_announcements_use_case,
)
from apps.tenants.application.issues import (
    get_owner_issues_use_case,
    mark_owner_issues_read_use_case,
    update_owner_issue_status_use_case,
)
from apps.tenants.application.stay_requests import (
    get_owner_stay_requests_use_case,
    update_owner_stay_request_status_use_case,
)
from apps.tenants.interfaces.stay_request_serializers import (
    TenantStayRequestSerializer,
    UpdateStayRequestStatusSerializer,
)
from apps.tenants.serializers import (
    ReviewTenantIDProofSerializer,
    TenantIssueSerializer,
    TenantJoiningRequestSerializer,
    TenantScheduledVisitSerializer,
    UpdateJoiningRequestStatusSerializer,
    UpdateScheduledVisitStatusSerializer,
    UpdateTenantIssueStatusSerializer,
)
from apps.bookings.application.scheduled_visits import (
    get_owner_scheduled_visits_use_case,
    update_scheduled_visit_status_use_case,
)
from apps.tenants.services import (
    get_owner_joining_requests_use_case,
    review_tenant_id_proof_use_case,
    update_joining_request_status_use_case,
)
from shared.pagination import StandardPagination
from shared.response import standard_response
from shared.utils import normalize_mobile


class OwnerMeView(APIView):
    """GET, PATCH /owners/me - Owner profile management."""
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(summary="Get Owner Profile", responses={200: OwnerProfileSerializer})
    def get(self, request: Request) -> Response:
        owner = get_owner_profile_use_case(request.user)
        serializer = OwnerProfileSerializer(owner)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=serializer.data, meta={"requestId": request_id})

    @extend_schema(
        summary="Update Owner Profile",
        request=UpdateOwnerProfileSerializer,
        responses={200: OwnerProfileSerializer},
    )
    def patch(self, request: Request) -> Response:
        serializer = UpdateOwnerProfileSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated_owner = update_owner_profile_use_case(request.user, serializer.validated_data)
        out_serializer = OwnerProfileSerializer(updated_owner)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out_serializer.data, meta={"requestId": request_id})


class OwnerPropertiesView(APIView):
    """
    GET /owners/me/properties - Paginated list of properties owned by authenticated owner.
    Supports filtering by status, propertyType, and city, with configurable sorting.
    """
    permission_classes = [IsAuthenticated, IsOwner]
    pagination_class = StandardPagination

    @extend_schema(
        summary="List Owner Properties",
        description="Fetch paginated list of properties belonging to current authenticated owner.",
        parameters=[
            OpenApiParameter(name="status", description="Filter by status (e.g. DRAFT, ACTIVE)", required=False, type=str),
            OpenApiParameter(name="propertyType", description="Filter by property type (e.g. PG, APARTMENT)", required=False, type=str),
            OpenApiParameter(name="city", description="Filter by city name", required=False, type=str),
            OpenApiParameter(name="sortBy", description="Sort field (created_at, name, city)", required=False, type=str),
            OpenApiParameter(name="order", description="Sort order ('asc' or 'desc')", required=False, type=str),
            OpenApiParameter(name="page", description="0-indexed page number", required=False, type=int),
            OpenApiParameter(name="size", description="Page size (default 20, max 100)", required=False, type=int),
        ],
        responses={200: PropertyResponseSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        status_param = request.query_params.get("status")
        property_type = request.query_params.get("propertyType")
        city = request.query_params.get("city")
        sort_by = request.query_params.get("sortBy", "created_at")
        order = request.query_params.get("order", "desc")

        queryset = list_owner_properties_use_case(
            owner_mobile=request.user.mobile,
            status=status_param,
            property_type=property_type,
            city=city,
            sort_by=sort_by,
            order=order,
        )

        from apps.properties.interfaces.serializers import build_property_serializer_context
        paginator = self.pagination_class()
        page = paginator.paginate_queryset(queryset, request, view=self)
        if page is not None:
            serializer = PropertyResponseSerializer(
                page,
                many=True,
                context=build_property_serializer_context(page),
            )
            return paginator.get_paginated_response(serializer.data)

        items = list(queryset)
        serializer = PropertyResponseSerializer(
            items,
            many=True,
            context=build_property_serializer_context(items),
        )
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=serializer.data, meta={"requestId": request_id})


class OwnerDataView(APIView):
    """
    GET /api/owner_data/<phone>/ or GET /api/owner_data/
    Requires JWT Authentication. Only the authenticated owner can access their property data.
    """
    permission_classes = [IsAuthenticated, IsOwner]

    def get(self, request: Request, phone: str = "") -> Response:
        from apps.core.cache_utils import cached_get_or_set, owner_data_cache_key
        auth_phone = getattr(request.user, "mobile", "")
        target_phone = normalize_mobile(phone) if phone else auth_phone

        target_digits = "".join(filter(str.isdigit, str(target_phone)))[-10:]
        auth_digits = "".join(filter(str.isdigit, str(auth_phone)))[-10:]

        # Strict resource ownership enforcement: owners can only access their own data
        if target_digits and auth_digits and target_digits != auth_digits and getattr(request.user, "role", "") != "ADMIN":
            raise PermissionDenied("You do not have permission to access another owner's property data.")

        prop_scope = (
            request.query_params.get("property_code")
            or request.query_params.get("propertyCode")
            or request.query_params.get("property_id")
            or request.query_params.get("propertyId")
            or ""
        ).strip()
        cache_key = owner_data_cache_key(request.user.id, target_digits or auth_digits or "me", prop_scope)
        cached_payload = cached_get_or_set(
            cache_key,
            lambda: self._build_owner_data_payload(request, auth_phone, target_phone, auth_digits, target_digits),
            timeout=20,
        )
        return Response(cached_payload, status=status.HTTP_200_OK)

    def _build_owner_data_payload(self, request: Request, auth_phone: str, target_phone: str, auth_digits: str, target_digits: str):

        # 1. First resolve owner linked directly to the authenticated user
        owner = getattr(request.user, "owner_profile", None)
        if not owner:
            owner = Owner.objects.filter(user=request.user).first()
        if not owner:
            owner = OwnerRepository.get_by_mobile(auth_phone) or (OwnerRepository.get_by_mobile(target_phone) if target_digits == auth_digits else None)
        if not owner:
            owner, _ = Owner.objects.get_or_create(
                user=request.user,
                defaults={
                    "mobile_number": auth_phone or target_phone,
                    "owner_id": auth_digits or target_digits,
                    "full_name": getattr(request.user, "name", "") or getattr(request.user, "fullName", "") or "Registered Owner",
                }
            )

        # 2. Retrieve property strictly owned by THIS owner
        owner_digits = "".join(filter(str.isdigit, str(owner.mobile_number or auth_phone or "")))[-10:]
        owner_filter = Q(owner=owner)
        if owner.mobile_number:
            owner_filter |= Q(owner__mobile_number=owner.mobile_number)
        if owner_digits:
            owner_filter |= Q(owner__mobile_number__endswith=owner_digits)

        prop_qs = Property.objects.filter(owner_filter).distinct()

        # Check if caller requested a specific property by code or ID
        prop_param = (
            request.query_params.get("property_code")
            or request.query_params.get("propertyCode")
            or request.query_params.get("property_id")
            or request.query_params.get("propertyId")
            or ""
        ).strip()
        property_obj = None
        if prop_param:
            from shared.exceptions import ResourceNotFoundError
            parsed_uuid = None
            try:
                parsed_uuid = uuid.UUID(str(prop_param))
                property_obj = prop_qs.filter(id=parsed_uuid).first()
            except (ValueError, AttributeError, TypeError):
                pass
            if not property_obj:
                property_obj = prop_qs.filter(property_code=prop_param).first()
            if not property_obj:
                exists_other = (
                    Property.objects.filter(id=parsed_uuid).exists()
                    if parsed_uuid is not None
                    else Property.objects.filter(property_code=prop_param).exists()
                )
                if exists_other and getattr(request.user, "role", "") != "ADMIN":
                    raise PermissionDenied("You do not have permission to access this property.")
                raise ResourceNotFoundError(message=f"Property '{prop_param}' not found.")

        if not property_obj:
            property_obj = prop_qs.order_by("-created_at").first()

        floors_data = []
        if property_obj:
            floors_data = PropertyResponseSerializer().get_floors(property_obj)

        owner_full = owner.full_name or "Registered Owner"
        raw_name = property_obj.name if property_obj and property_obj.name else ""
        if raw_name and raw_name != owner_full:
            prop_name = raw_name
        else:
            prop_name = f"{owner_full}'s Stay"

        data = {
            "id": str(property_obj.id) if property_obj else "",
            "propertyId": str(property_obj.id) if property_obj else "",
            "ownerId": str(owner.id) if owner else "",
            "propertyName": prop_name,
            "property_name": prop_name,
            "ownerName": owner_full,
            "owner_name": owner_full,
            "location": property_obj.location_name if property_obj else "",
            "address": property_obj.location_name if property_obj else "",
            "property_code": property_obj.property_code if property_obj else f"PRP-{auth_digits}",
            "basicRent": float(property_obj.basic_rent) if property_obj else 0.0,
            "securityDeposit": float(property_obj.security_deposit) if property_obj else 0.0,
            "security_deposit": float(property_obj.security_deposit) if property_obj else 0.0,
            "deposit": float(property_obj.security_deposit) if property_obj else 0.0,
            "depositAmount": float(property_obj.security_deposit) if property_obj else 0.0,
            "acExtraCharge": float(property_obj.ac_extra_charge) if property_obj else 0.0,
            "ac_extra_charge": float(property_obj.ac_extra_charge) if property_obj else 0.0,
            "acCharges": float(property_obj.ac_extra_charge) if property_obj else 0.0,
            "facilities": property_obj.facilities if property_obj else [],
            "floors": floors_data,
            "step1": {
                "name": owner.full_name or "Registered Owner",
                "property_name": prop_name,
                "area": property_obj.location_name if property_obj else "",
                "owner_img_field": owner.profile_image or "",
                "phone": owner.mobile_number,
                "id_type": owner.id_type,
                "id_number": owner.id_number,
                "property_code": property_obj.property_code if property_obj else f"PRP-{auth_digits}",
            },
            "step2": {
                "property_details": {
                    "property_name": prop_name,
                    "location": property_obj.location_name if property_obj else "",
                    "gallery_images": property_obj.gallery_images if property_obj else [],
                    "cover_image": property_obj.cover_image if property_obj else "",
                    "basic_rent": float(property_obj.basic_rent) if property_obj else 0.0,
                    "security_deposit": float(property_obj.security_deposit) if property_obj else 0.0,
                    "deposit": float(property_obj.security_deposit) if property_obj else 0.0,
                    "ac_extra_charge": float(property_obj.ac_extra_charge) if property_obj else 0.0,
                    "acExtraCharge": float(property_obj.ac_extra_charge) if property_obj else 0.0,
                    "facilities": property_obj.facilities if property_obj else [],
                    "floors": floors_data,
                },
                "floors": floors_data,
            },
            "property_type": property_obj.stay_type if property_obj else "Hostel",
            "status": owner.status,
        }
        return data


class OwnerProfileUpdateView(APIView):
    """
    PUT / POST /api/owner_profile_update/<phone>/ or /api/owner_profile_update/
    Requires JWT Authentication. Only the authenticated owner can update their profile.
    """
    permission_classes = [IsAuthenticated, IsOwner]

    def _handle_update(self, request: Request, phone: str = "") -> Response:
        auth_phone = getattr(request.user, "mobile", "")
        target_phone = normalize_mobile(phone) if phone else auth_phone
        target_digits = "".join(filter(str.isdigit, str(target_phone)))[-10:]
        auth_digits = "".join(filter(str.isdigit, str(auth_phone)))[-10:]

        # Strict resource ownership enforcement
        is_owner_match = (
            (target_digits and auth_digits and target_digits == auth_digits)
            or target_phone == auth_phone
        )
        if not is_owner_match and getattr(request.user, "role", "") != "ADMIN":
            raise PermissionDenied("You do not have permission to update another owner's profile.")

        owner = getattr(request.user, "owner_profile", None)
        if not owner:
            owner = Owner.objects.filter(user=request.user).first()
        if not owner:
            owner = OwnerRepository.get_by_mobile(target_phone) or OwnerRepository.get_by_mobile(auth_phone)

        # Handle file upload or image string (including explicit clear via "" / null)
        update_payload: dict = {}
        if "profile_image" in request.FILES:
            file_obj = request.FILES["profile_image"]
            update_payload["profile_image"] = f"uploaded_{file_obj.name}"
        elif "owner_img_field" in request.FILES:
            file_obj = request.FILES["owner_img_field"]
            update_payload["profile_image"] = f"uploaded_{file_obj.name}"
        else:
            for img_key in ("profile_image", "profileImage", "image", "owner_img_field"):
                if img_key in request.data:
                    raw_img = request.data.get(img_key)
                    update_payload["profile_image"] = "" if raw_img is None else str(raw_img).strip()
                    break

        if "name" in request.data:
            update_payload["fullName"] = request.data.get("name")
        if "fullName" in request.data:
            update_payload["fullName"] = request.data.get("fullName")

        if owner and update_payload:
            OwnerRepository.update_profile(owner, update_payload)

        # Update property details if provided
        property_name = request.data.get("property_name") or request.data.get("propertyName")
        area = request.data.get("area") or request.data.get("location")
        raw_floors = request.data.get("floors") or request.data.get("layout_data")
        raw_rent = request.data.get("basic_rent") or request.data.get("basicRent")
        raw_deposit = (
            request.data.get("security_deposit")
            or request.data.get("securityDeposit")
            or request.data.get("deposit")
            or request.data.get("depositAmount")
        )
        raw_facilities = request.data.get("facilities") or request.data.get("selectedFacilities")
        raw_ac = (
            request.data.get("ac_extra_charge")
            or request.data.get("acExtraCharge")
            or request.data.get("acCharges")
            or request.data.get("acCost")
        )
        raw_cover = request.data.get("cover_image") if "cover_image" in request.data else request.data.get("coverImage")
        raw_gallery = request.data.get("gallery_images") if "gallery_images" in request.data else request.data.get("galleryImages")

        # Parse stringified JSON if passed as string (e.g. from FormData)
        if isinstance(raw_floors, str):
            try:
                raw_floors = json.loads(raw_floors)
            except Exception:
                pass
        if isinstance(raw_gallery, str):
            try:
                raw_gallery = json.loads(raw_gallery)
            except Exception:
                pass

        has_prop_updates = any(v is not None for v in (
            property_name, area, raw_floors, raw_rent, raw_deposit, raw_facilities, raw_ac, raw_cover, raw_gallery
        ))

        if has_prop_updates:
            prop_param = (
                request.data.get("property_code")
                or request.data.get("propertyCode")
                or request.data.get("property_id")
                or request.data.get("propertyId")
                or request.query_params.get("property_code")
                or request.query_params.get("property_id")
            )
            digits = "".join(filter(str.isdigit, str(target_phone)))[-10:]
            owner_q = Q(owner__mobile_number=target_phone)
            if owner:
                owner_q |= Q(owner=owner)
            if digits:
                owner_q |= Q(owner__mobile_number__endswith=digits)
            prop_qs = Property.objects.filter(owner_q).distinct()

            property_obj = None
            if prop_param:
                from shared.exceptions import ResourceNotFoundError
                prop_param_clean = str(prop_param).strip()
                parsed_uuid = None
                try:
                    parsed_uuid = uuid.UUID(prop_param_clean)
                    property_obj = prop_qs.filter(id=parsed_uuid).first()
                except (ValueError, AttributeError, TypeError):
                    pass
                if not property_obj:
                    property_obj = prop_qs.filter(property_code=prop_param_clean).first()
                if not property_obj:
                    exists_other = (
                        Property.objects.filter(id=parsed_uuid).exists()
                        if parsed_uuid is not None
                        else Property.objects.filter(property_code=prop_param_clean).exists()
                    )
                    if exists_other and getattr(request.user, "role", "") != "ADMIN":
                        raise PermissionDenied("You do not have permission to modify this property.")
                    raise ResourceNotFoundError(message=f"Property '{prop_param_clean}' not found.")
            if not property_obj:
                property_obj = prop_qs.order_by("-created_at").first()

            if property_obj:
                updated_fields = ["updated_at"]
                if property_name:
                    property_obj.name = str(property_name).strip()
                    updated_fields.append("name")
                if area:
                    property_obj.location_name = str(area).strip()
                    updated_fields.append("location_name")
                if raw_rent is not None:
                    try:
                        property_obj.basic_rent = float(raw_rent)
                        updated_fields.append("basic_rent")
                    except (ValueError, TypeError):
                        pass
                if raw_deposit is not None:
                    try:
                        property_obj.security_deposit = max(0.0, float(raw_deposit))
                        updated_fields.append("security_deposit")
                    except (ValueError, TypeError):
                        pass
                if raw_facilities is not None:
                    property_obj.facilities = list(raw_facilities) if isinstance(raw_facilities, list) else []
                    updated_fields.append("facilities")
                if raw_ac is not None:
                    from apps.properties.domain.facilities import resolve_ac_extra_charge
                    target_fac = property_obj.facilities
                    property_obj.ac_extra_charge = resolve_ac_extra_charge(target_fac, raw_ac)
                    updated_fields.append("ac_extra_charge")

                if raw_floors is not None and isinstance(raw_floors, list):
                    from apps.tenants.application.allocation_sync import sync_tenant_allocations_from_floors

                    property_obj.layout_data = raw_floors
                    property_obj.total_floors = len(raw_floors)
                    updated_fields.extend(["layout_data", "total_floors"])
                    PropertyRepository.sync_building_floors_and_rooms(property_obj, raw_floors)
                    sync_tenant_allocations_from_floors(property_obj, raw_floors)

                if raw_gallery is not None and isinstance(raw_gallery, list):
                    cleaned_gallery = [
                        str(img).strip()
                        for img in raw_gallery
                        if isinstance(img, str) and str(img).strip()
                    ]
                    property_obj.gallery_images = cleaned_gallery
                    updated_fields.append("gallery_images")
                    if raw_cover is None:
                        property_obj.cover_image = cleaned_gallery[0] if cleaned_gallery else ""
                        updated_fields.append("cover_image")

                if raw_cover is not None:
                    property_obj.cover_image = str(raw_cover).strip()
                    updated_fields.append("cover_image")

                property_obj.save(update_fields=list(set(updated_fields)))

        from apps.core.cache_utils import bump_owner_cache_version
        bump_owner_cache_version(request.user.id)

        return Response(
            {"success": True, "message": "Owner profile updated successfully"},
            status=200,
        )

    def put(self, request: Request, phone: str = "") -> Response:
        return self._handle_update(request, phone)

    def post(self, request: Request, phone: str = "") -> Response:
        return self._handle_update(request, phone)


def _filter_queryset_by_property_params(qs, request: Request):
    """Scope an owner list queryset to a specific property when property_code or property_id is provided."""
    prop_code = (
        request.query_params.get("property_code")
        or request.query_params.get("propertyCode")
        or ""
    ).strip()
    prop_id = (
        request.query_params.get("property_id")
        or request.query_params.get("propertyId")
        or ""
    ).strip()
    if prop_code:
        return qs.filter(property__property_code=prop_code)
    if prop_id:
        if prop_id.startswith("PRP-"):
            return qs.filter(property__property_code=prop_id)
        try:
            parsed_uuid = uuid.UUID(prop_id)
            return qs.filter(property_id=parsed_uuid)
        except (ValueError, AttributeError, TypeError):
            return qs.filter(property__property_code=prop_id)
    return qs


class OwnerJoiningRequestListView(APIView):
    """GET: Owner lists all joining requests received for their properties."""
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(
        summary="List Owner Received Joining Requests",
        responses={200: TenantJoiningRequestSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        status_param = request.query_params.get("status")
        requests_qs = _filter_queryset_by_property_params(
            get_owner_joining_requests_use_case(request.user, status=status_param),
            request,
        )
        return StandardPagination.paginate_and_respond(
            request, requests_qs, TenantJoiningRequestSerializer, view=self
        )


class OwnerJoiningRequestDetailView(APIView):
    """
    PATCH: Owner updates joining request status (Approve / Reject).
    POST: Direct action for approve or reject.
    """
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(
        summary="Update Joining Request Status",
        request=UpdateJoiningRequestStatusSerializer,
        responses={200: TenantJoiningRequestSerializer},
    )
    def patch(self, request: Request, request_id: str) -> Response:
        serializer = UpdateJoiningRequestStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        floor = serializer.validated_data.get("floor", "")
        room_number = serializer.validated_data.get("roomNumber") or serializer.validated_data.get("room_number", "")
        bed_number = serializer.validated_data.get("bedNumber") or serializer.validated_data.get("bed_number", "")
        room_ac_type = serializer.validated_data.get("roomAcType") or serializer.validated_data.get("room_ac_type", "")
        sharing = serializer.validated_data.get("sharing", "")
        monthly_rent = (
            serializer.validated_data.get("monthlyRent")
            if serializer.validated_data.get("monthlyRent") is not None
            else serializer.validated_data.get("monthly_rent")
        )
        updated = update_joining_request_status_use_case(
            user=request.user,
            request_id=request_id,
            new_status=serializer.validated_data["status"],
            admin_note=serializer.validated_data.get("adminNote") or serializer.validated_data.get("admin_note", ""),
            floor=floor,
            room_number=room_number,
            bed_number=bed_number,
            room_ac_type=room_ac_type,
            sharing=sharing,
            monthly_rent=monthly_rent,
        )
        out = TenantJoiningRequestSerializer(updated)
        _notify_tenant_joining_update(updated)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})

    def post(self, request: Request, request_id: str, action: str = "") -> Response:
        target_status = "Approved" if str(action).lower() == "approve" else "Rejected"
        admin_note = request.data.get("adminNote") or request.data.get("admin_note", "")
        floor = request.data.get("floor", "")
        room_number = request.data.get("roomNumber") or request.data.get("room_number", "")
        bed_number = request.data.get("bedNumber") or request.data.get("bed_number", "")
        room_ac_type = request.data.get("roomAcType") or request.data.get("room_ac_type", "")
        sharing = request.data.get("sharing", "")
        monthly_rent = (
            request.data.get("monthlyRent")
            if request.data.get("monthlyRent") is not None
            else request.data.get("monthly_rent")
        )
        updated = update_joining_request_status_use_case(
            user=request.user,
            request_id=request_id,
            new_status=target_status,
            admin_note=admin_note,
            floor=floor,
            room_number=room_number,
            bed_number=bed_number,
            room_ac_type=room_ac_type,
            sharing=sharing,
            monthly_rent=monthly_rent,
        )
        out = TenantJoiningRequestSerializer(updated)
        _notify_tenant_joining_update(updated)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})


class OwnerIDProofReviewView(APIView):
    """
    PATCH, POST /owners/joining-requests/<request_id>/id-proof/
    Owner reviews and approves or rejects tenant's submitted ID proof.
    """
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(
        summary="Review and Approve/Reject Tenant ID Proof",
        request=ReviewTenantIDProofSerializer,
        responses={200: TenantJoiningRequestSerializer},
    )
    def patch(self, request: Request, request_id: str) -> Response:
        serializer = ReviewTenantIDProofSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = review_tenant_id_proof_use_case(
            user=request.user,
            request_id=request_id,
            status=serializer.validated_data["status"],
            admin_note=serializer.validated_data.get("adminNote") or serializer.validated_data.get("admin_note", ""),
        )
        out = TenantJoiningRequestSerializer(updated)
        _notify_tenant_joining_update(updated)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})

    def post(self, request: Request, request_id: str, action: str = "") -> Response:
        target_status = "Approved" if str(action).lower() == "approve" else request.data.get("status", "Approved")
        admin_note = request.data.get("adminNote") or request.data.get("admin_note", "")
        updated = review_tenant_id_proof_use_case(
            user=request.user,
            request_id=request_id,
            status=target_status,
            admin_note=admin_note,
        )
        out = TenantJoiningRequestSerializer(updated)
        _notify_tenant_joining_update(updated)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})


def _notify_tenant_joining_update(updated) -> None:
    from apps.core.cache_utils import invalidate_cache_keys, tenant_stay_cache_key
    from apps.core.realtime import mark_live_event_updated

    tenant_user_id = getattr(getattr(updated, "tenant", None), "user_id", None)
    if tenant_user_id:
        invalidate_cache_keys([tenant_stay_cache_key(tenant_user_id)])
    mark_live_event_updated()


class OwnerScheduledVisitListView(APIView):
    """
    GET /owners/visits/
    List scheduled prospect visits for owner's properties.
    Supports filtering by status (Scheduled, Completed, Cancelled) and date (YYYY-MM-DD).
    """
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(
        summary="List Owner Property Scheduled Visits",
        parameters=[
            OpenApiParameter(name="status", description="Filter by status", required=False, type=str),
            OpenApiParameter(name="date", description="Filter by visit date YYYY-MM-DD", required=False, type=str),
        ],
        responses={200: TenantScheduledVisitSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        status_param = request.query_params.get("status")
        date_param = request.query_params.get("date")
        visits = _filter_queryset_by_property_params(
            get_owner_scheduled_visits_use_case(
                user=request.user,
                status=status_param,
                visit_date=date_param,
            ),
            request,
        )
        return StandardPagination.paginate_and_respond(
            request, visits, TenantScheduledVisitSerializer, view=self
        )


class OwnerScheduledVisitDetailView(APIView):
    """
    PATCH, POST /owners/visits/<visit_id>/
    Owner updates status of a scheduled visit (e.g. Completed, Cancelled, No Show).
    """
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(
        summary="Update Scheduled Visit Status",
        request=UpdateScheduledVisitStatusSerializer,
        responses={200: TenantScheduledVisitSerializer},
    )
    def patch(self, request: Request, visit_id: str) -> Response:
        serializer = UpdateScheduledVisitStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = update_scheduled_visit_status_use_case(
            user=request.user,
            visit_id=visit_id,
            new_status=serializer.validated_data["status"],
            admin_note=serializer.validated_data.get("adminNote") or serializer.validated_data.get("admin_note", ""),
        )
        out = TenantScheduledVisitSerializer(updated)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})

    def post(self, request: Request, visit_id: str) -> Response:
        target_status = request.data.get("status", "Completed")
        admin_note = request.data.get("adminNote") or request.data.get("admin_note", "")
        updated = update_scheduled_visit_status_use_case(
            user=request.user,
            visit_id=visit_id,
            new_status=target_status,
            admin_note=admin_note,
        )
        out = TenantScheduledVisitSerializer(updated)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})


class OwnerIssueListView(APIView):
    """GET /owners/issues/ - Owner lists maintenance issues raised for their properties."""
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(
        summary="List Owner Received Hostel Issues",
        responses={200: TenantIssueSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        status_param = request.query_params.get("status")
        issues = _filter_queryset_by_property_params(
            get_owner_issues_use_case(
                request.user,
                status=status_param,
            ),
            request,
        )
        return StandardPagination.paginate_and_respond(
            request, issues, TenantIssueSerializer, view=self
        )


class OwnerIssueDetailView(APIView):
    """PATCH /owners/issues/<issue_id>/ - Owner updates issue status or read state."""
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(
        summary="Update Hostel Issue Status",
        request=UpdateTenantIssueStatusSerializer,
        responses={200: TenantIssueSerializer},
    )
    def patch(self, request: Request, issue_id: str) -> Response:
        serializer = UpdateTenantIssueStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        owner_note = data.get("ownerNote") if "ownerNote" in data else data.get("owner_note")
        is_read = data.get("isRead") if "isRead" in data else data.get("is_read")
        updated = update_owner_issue_status_use_case(
            user=request.user,
            issue_id=issue_id,
            new_status=data.get("status"),
            owner_note=owner_note,
            is_read=is_read,
        )
        out = TenantIssueSerializer(updated)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})

    def post(self, request: Request, issue_id: str) -> Response:
        return self.patch(request, issue_id)


class OwnerIssueMarkReadView(APIView):
    """POST /owners/issues/mark-read/ - Mark one or all owner issues as read."""
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(summary="Mark Owner Issues Read")
    def post(self, request: Request) -> Response:
        issue_id = request.data.get("issueId") or request.data.get("issue_id")
        updated_count = mark_owner_issues_read_use_case(request.user, issue_id=issue_id)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data={"markedRead": updated_count},
            meta={"requestId": request_id_val},
        )


class OwnerStayRequestListView(APIView):
    """GET /owners/stay-requests/ - Owner lists Room Change & Vacate requests from tenants."""
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(
        summary="List Owner Received Stay Requests",
        responses={200: TenantStayRequestSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        stay_requests = _filter_queryset_by_property_params(
            get_owner_stay_requests_use_case(request.user),
            request,
        )
        return StandardPagination.paginate_and_respond(
            request, stay_requests, TenantStayRequestSerializer, view=self
        )


class OwnerStayRequestDetailView(APIView):
    """PATCH, POST /owners/stay-requests/<request_id>/status/ - Approve or reject stay request."""
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(
        summary="Update Tenant Stay Request Status",
        request=UpdateStayRequestStatusSerializer,
        responses={200: TenantStayRequestSerializer},
    )
    def patch(self, request: Request, request_id: str) -> Response:
        serializer = UpdateStayRequestStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        owner_note = data.get("adminNote") or data.get("ownerNote") or ""
        effective_date = data.get("vacatedDate") or data.get("vacated_date") or data.get("effectiveDate") or data.get("effective_date") or ""
        effective_time = data.get("vacatedTime") or data.get("vacated_time") or data.get("effectiveTime") or data.get("effective_time") or ""
        updated = update_owner_stay_request_status_use_case(
            user=request.user,
            request_id=request_id,
            new_status=data["status"],
            owner_note=owner_note,
            effective_date=str(effective_date or "").strip(),
            effective_time=str(effective_time or "").strip(),
        )
        out = TenantStayRequestSerializer(updated)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})

    def post(self, request: Request, request_id: str) -> Response:
        return self.patch(request, request_id)


class OwnerAnnouncementListCreateView(APIView):
    """GET, POST /owners/announcements/ - Owner lists or creates property announcements."""
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(summary="List Owner Announcements")
    def get(self, request: Request) -> Response:
        property_id = request.query_params.get("propertyId") or request.query_params.get("property_id")
        items = list_owner_announcements_use_case(request.user, property_id=property_id)
        return StandardPagination.paginate_and_respond(request, items, view=self)

    @extend_schema(summary="Create Owner Announcement")
    def post(self, request: Request) -> Response:
        created = create_owner_announcement_use_case(request.user, request.data)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data=created,
            status_code=status.HTTP_201_CREATED,
            meta={"requestId": request_id_val},
        )


class OwnerAnnouncementDetailView(APIView):
    """DELETE /owners/announcements/<announcement_id>/ - Owner deletes an announcement."""
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(summary="Delete Owner Announcement")
    def delete(self, request: Request, announcement_id: str) -> Response:
        delete_owner_announcement_use_case(request.user, announcement_id)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data={"deleted": True, "id": announcement_id},
            meta={"requestId": request_id_val},
        )


class OwnerTenantDetailsView(APIView):
    """
    GET /owners/tenants/details/ - List owner's active & vacated tenants with Aadhaar front/back,
    complete payment history during their stay, and vacated date & time.
    POST /owners/tenants/details/ - Record or update vacated date & time for a tenant.
    """
    permission_classes = [IsAuthenticated, IsOwner]

    @extend_schema(summary="Get Owner Tenant Details with Documents, Payments & Vacate History")
    def get(self, request: Request) -> Response:
        property_id = request.query_params.get("property_id") or request.query_params.get("propertyId")
        property_code = request.query_params.get("property_code") or request.query_params.get("propertyCode")
        payload = get_owner_tenant_details_use_case(
            request.user,
            property_id=property_id,
            property_code=property_code,
        )
        tenants_list = payload.get("tenants") if isinstance(payload, dict) else None
        if isinstance(tenants_list, list):
            paginator = StandardPagination()
            page = paginator.paginate_queryset(tenants_list, request, view=self)
            if page is not None:
                payload["tenants"] = page
                return paginator.get_paginated_response(payload)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=payload, meta={"requestId": request_id_val})

    @extend_schema(summary="Record or Update Tenant Vacate Date and Time")
    def post(self, request: Request) -> Response:
        result = record_owner_tenant_vacate_use_case(request.user, request.data)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id_val})


class OwnerExpenseListView(APIView):
    """GET /api/owner-expenses/<phone>/ - List owner expenses with pagination."""
    permission_classes = [IsAuthenticated, IsOwner]

    def get(self, request: Request, phone: str = "") -> Response:
        from apps.owners.application.expenses_and_payments import list_owner_expenses_use_case
        expenses = list_owner_expenses_use_case(request.user, phone=phone)
        paginator = StandardPagination()
        page = paginator.paginate_queryset(expenses, request, view=self)
        if page is not None:
            resp = paginator.get_paginated_response(page)
            resp.data["expenses"] = resp.data.get("data", [])
            return resp
        request_id_val = getattr(request, "request_id", "req_unknown")
        return Response({"success": True, "expenses": expenses, "data": expenses, "meta": {"requestId": request_id_val}})


class OwnerExpenseCreateView(APIView):
    """POST /api/add-expense/ - Create an owner expense."""
    permission_classes = [IsAuthenticated, IsOwner]

    def post(self, request: Request) -> Response:
        from apps.owners.application.expenses_and_payments import create_owner_expense_use_case
        created = create_owner_expense_use_case(request.user, request.data)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=created, status_code=status.HTTP_201_CREATED, meta={"requestId": request_id_val})


class OwnerExpenseUpdateView(APIView):
    """PUT, PATCH /api/update-expense/<expense_id>/ - Update an owner expense."""
    permission_classes = [IsAuthenticated, IsOwner]

    def put(self, request: Request, expense_id: str) -> Response:
        from apps.owners.application.expenses_and_payments import update_owner_expense_use_case
        updated = update_owner_expense_use_case(request.user, expense_id, request.data)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=updated, meta={"requestId": request_id_val})

    def patch(self, request: Request, expense_id: str) -> Response:
        return self.put(request, expense_id)


class OwnerPaymentListView(APIView):
    """GET /api/owner-payments/<phone>/ - List owner payments with pagination."""
    permission_classes = [IsAuthenticated, IsOwner]

    def get(self, request: Request, phone: str = "") -> Response:
        from apps.core.cache_utils import cached_get_or_set, owner_payments_cache_key
        from apps.owners.application.expenses_and_payments import list_owner_payments_use_case
        property_id = (request.query_params.get("property_id") or request.query_params.get("propertyId") or "").strip()
        property_code = (request.query_params.get("property_code") or request.query_params.get("propertyCode") or "").strip()
        prop_scope = property_code or property_id
        cache_key = owner_payments_cache_key(request.user.id, phone=phone, prop_scope=prop_scope)
        items = cached_get_or_set(
            cache_key,
            lambda: list_owner_payments_use_case(
                request.user,
                phone=phone,
                property_id=property_id,
                property_code=property_code,
            ),
            timeout=20,
        )
        return StandardPagination.paginate_and_respond(request, items, view=self)


class OwnerPaymentUpdateView(APIView):
    """POST, PATCH /api/update-payment/ - Update payment verification/status."""
    permission_classes = [IsAuthenticated, IsOwner]

    def post(self, request: Request) -> Response:
        from apps.owners.application.expenses_and_payments import update_owner_payment_use_case
        updated = update_owner_payment_use_case(request.user, request.data)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=updated, meta={"requestId": request_id_val})

    def patch(self, request: Request) -> Response:
        return self.post(request)


class OwnerSendTenantNotificationView(APIView):
    """POST /api/send-tenant-notification/ - Send payment reminder or message to tenant."""
    permission_classes = [IsAuthenticated, IsOwner]

    def post(self, request: Request) -> Response:
        from apps.owners.application.expenses_and_payments import send_tenant_notification_use_case
        result = send_tenant_notification_use_case(request.user, request.data)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id_val})


class OwnerLegacyVacateListView(APIView):
    """GET /api/vacate/requests/ - Compatibility list for Vacate Notice stay requests."""
    permission_classes = [IsAuthenticated, IsOwner]

    def get(self, request: Request) -> Response:
        stay_requests = _filter_queryset_by_property_params(
            get_owner_stay_requests_use_case(request.user),
            request,
        )
        serialized = TenantStayRequestSerializer(stay_requests, many=True).data
        vacate_items = [
            {
                "id": str(r.get("id", "")),
                "requestSource": "stay_request",
                "status": r.get("status") or "Pending",
                "tenant_name": r.get("tenantName") or "Tenant",
                "tenant_phone": r.get("tenantPhone") or "N/A",
                "property_name": r.get("propertyName") or "Property",
                "room_number": r.get("currentRoom") or "N/A",
                "floor_number": r.get("currentFloor") or "N/A",
                "bed_number": r.get("currentBed") or None,
                "created_at": r.get("effectiveDate") or r.get("dateSubmitted") or "",
                "remarks": r.get("reason") or "",
            }
            for r in serialized
            if (r.get("requestType") or r.get("type")) == "Vacate Notice"
        ]
        paginator = StandardPagination()
        page = paginator.paginate_queryset(vacate_items, request, view=self)
        if page is not None:
            resp = paginator.get_paginated_response(page)
            resp.data["requests"] = resp.data.get("data", [])
            return resp
        return Response({"success": True, "requests": vacate_items, "data": vacate_items})


class OwnerLegacyVacateActionView(APIView):
    """POST /api/vacate/requests/<request_id>/action/ - Compatibility action endpoint."""
    permission_classes = [IsAuthenticated, IsOwner]

    def post(self, request: Request, request_id: str) -> Response:
        raw_action = str(request.data.get("action") or request.data.get("status") or "").strip().lower()
        target_status = "Approved" if raw_action in ("approve", "approved", "accept") else "Rejected"
        updated = update_owner_stay_request_status_use_case(
            user=request.user,
            request_id=request_id,
            new_status=target_status,
            owner_note=str(request.data.get("remarks") or request.data.get("adminNote") or ""),
        )
        return standard_response(data=TenantStayRequestSerializer(updated).data)


class OwnerLegacyHostelChangeListView(APIView):
    """GET /api/hostel-change/all/<owner_phone>/ - Compatibility list for Room/Hostel Change requests."""
    permission_classes = [IsAuthenticated, IsOwner]

    def get(self, request: Request, owner_phone: str = "") -> Response:
        stay_requests = _filter_queryset_by_property_params(
            get_owner_stay_requests_use_case(request.user),
            request,
        )
        serialized = TenantStayRequestSerializer(stay_requests, many=True).data
        change_items = [
            {
                "id": str(r.get("id", "")),
                "status": str(r.get("status") or "Pending").lower(),
                "tenant_name": r.get("tenantName") or "Tenant",
                "tenant_phone": r.get("tenantPhone") or "",
                "target_property_name": r.get("propertyName") or "",
                "target_hostel_name": r.get("propertyName") or "",
                "current_property_name": r.get("propertyName") or "",
                "requested_floor": r.get("requestedFloor") or "",
                "requested_room": r.get("requestedRoom") or "",
                "requested_bed": r.get("requestedBed") or "",
                "expected_joining_date": r.get("effectiveDate") or "",
                "reason": r.get("reason") or "",
                "message_to_owner": r.get("reason") or "",
                "created_at": r.get("createdAtIso") or "",
            }
            for r in serialized
            if (r.get("requestType") or r.get("type")) != "Vacate Notice"
        ]

        # Include real booking/joining requests (exclude manually registered existing tenants)
        from apps.tenants.models import TenantJoiningRequest
        joining_qs = _filter_queryset_by_property_params(
            get_owner_joining_requests_use_case(request.user),
            request,
        )
        for req in joining_qs:
            if str(req.status or "").lower() == "withdrawn":
                continue
            if getattr(req, "category", None) == TenantJoiningRequest.Category.EXISTING_TENANT:
                continue
            t = req.tenant
            p = req.property
            check_in_str = req.check_in_date.isoformat() if req.check_in_date else ""
            msg_str = getattr(req, "message", "") or ""
            change_items.append({
                "id": str(req.id),
                "status": str(req.status or "Pending").lower(),
                "tenant_name": (t.full_name if t else "") or "Tenant",
                "tenant_phone": (t.mobile_number if t else "") or "",
                "target_property_name": (p.name if p else "") or "",
                "target_hostel_name": (p.name if p else "") or "",
                "current_property_name": (t.current_property_name if t else "") or "",
                "requested_floor": req.floor or "",
                "requested_room": req.room_number or "",
                "requested_bed": req.bed_number or "",
                "sharing": req.sharing or "",
                "room_ac_type": req.room_ac_type or "",
                "check_in_date": check_in_str,
                "expected_joining_date": check_in_str,
                "reason": msg_str,
                "message_to_owner": msg_str,
                "created_at": req.created_at.isoformat() if req.created_at else "",
            })

        change_items.sort(key=lambda item: item.get("created_at") or "", reverse=True)
        paginator = StandardPagination()
        page = paginator.paginate_queryset(change_items, request, view=self)
        if page is not None:
            resp = paginator.get_paginated_response(page)
            resp.data["requests"] = resp.data.get("data", [])
            return resp
        return Response({"success": True, "requests": change_items, "data": change_items})


class OwnerLegacyHostelChangeActionView(APIView):
    """POST /api/hostel-change/approve|reject/<request_id>/ - Compatibility action endpoint."""
    permission_classes = [IsAuthenticated, IsOwner]
    action_status = "Approved"

    def post(self, request: Request, request_id: str) -> Response:
        from apps.tenants.models import TenantJoiningRequest
        note = str(request.data.get("rejection_reason") or request.data.get("adminNote") or "")
        if TenantJoiningRequest.objects.filter(id=request_id).exists():
            updated = update_joining_request_status_use_case(
                user=request.user,
                request_id=request_id,
                new_status=self.action_status,
                admin_note=note,
            )
            return standard_response(data=TenantJoiningRequestSerializer(updated).data)

        updated = update_owner_stay_request_status_use_case(
            user=request.user,
            request_id=request_id,
            new_status=self.action_status,
            owner_note=note,
        )
        return standard_response(data=TenantStayRequestSerializer(updated).data)


class OwnerTenantSendOtpView(APIView):
    """POST /owners/tenants/send-otp/ - Owner sends OTP to tenant mobile for KYC registration."""
    permission_classes = [IsAuthenticated, IsOwner]

    def post(self, request: Request) -> Response:
        from apps.identity.services.auth_service import send_otp_use_case
        from shared.exceptions import ValidationError

        mobile_raw = str(
            request.data.get("mobile")
            or request.data.get("phone")
            or ""
        ).strip()
        digits = "".join(filter(str.isdigit, mobile_raw))
        if len(digits) < 10:
            raise ValidationError(message="Please enter a valid 10-digit tenant mobile number.")

        result = send_otp_use_case(mobile_raw=mobile_raw, purpose="VERIFICATION")
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})


class OwnerTenantVerifyOtpView(APIView):
    """POST /owners/tenants/verify-otp/ - Owner verifies tenant OTP without issuing tenant JWT tokens."""
    permission_classes = [IsAuthenticated, IsOwner]

    def post(self, request: Request) -> Response:
        from apps.identity.infrastructure.repositories import OtpRepository
        from apps.identity.models import OtpRequest
        from apps.identity.services.auth_service import _verify_otp_challenge
        from apps.tenants.repositories import TenantRepository
        from shared.exceptions import ValidationError
        from shared.utils import normalize_mobile

        mobile_raw = str(
            request.data.get("mobile")
            or request.data.get("phone")
            or ""
        ).strip()
        otp_code = str(request.data.get("otp") or "").strip()
        digits = "".join(filter(str.isdigit, mobile_raw))
        if len(digits) < 10:
            raise ValidationError(message="Please enter a valid 10-digit tenant mobile number.")
        if not otp_code:
            raise ValidationError(message="Please enter the OTP sent to the tenant's mobile number.")

        mobile = normalize_mobile(mobile_raw)
        otp_record = OtpRepository.get_latest_valid_otp(mobile, OtpRequest.Purpose.VERIFICATION)
        _verify_otp_challenge(otp_record, otp_code, error_cls=ValidationError)

        existing_tenant = TenantRepository.get_by_mobile(mobile)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data={
                "verified": True,
                "mobile": mobile,
                "existingTenant": existing_tenant is not None,
                "tenantName": getattr(existing_tenant, "full_name", "") if existing_tenant else "",
                "message": "Tenant mobile number verified successfully.",
            },
            meta={"requestId": request_id},
        )


class OwnerRegisterTenantView(APIView):
    """
    POST /owners/tenants/register/
    Complete OTP-verified tenant registration with Aadhaar KYC & bed allotment.
    Creates/updates User, Tenant, and an Approved TenantJoiningRequest so the
    tenant sees their full stay details in 'My Stay' upon logging in.
    """
    permission_classes = [IsAuthenticated, IsOwner]

    def post(self, request: Request) -> Response:
        from datetime import datetime
        from decimal import Decimal, InvalidOperation
        import uuid as _uuid

        from django.db import transaction
        from django.utils import timezone

        from apps.bookings.application.joining_requests import find_active_stay_in_other_property
        from apps.identity.infrastructure.repositories import OtpRepository, UserRepository
        from apps.identity.models import User
        from apps.owners.models import Owner
        from apps.properties.models import Property
        from apps.tenants.models import Tenant, TenantJoiningRequest
        from shared.exceptions import ResourceConflictError, ValidationError
        from shared.utils import normalize_mobile

        data = request.data or {}
        raw_phone = str(data.get("phone") or data.get("mobile") or "").strip()
        phone_digits = "".join(filter(str.isdigit, raw_phone))
        if len(phone_digits) < 10:
            raise ValidationError(message="Please enter a valid 10-digit tenant mobile number.")
        mobile = normalize_mobile(raw_phone)

        if not OtpRepository.has_recent_verified_otp(mobile, minutes=30):
            raise ValidationError(
                message="Tenant mobile number must be verified via OTP before completing registration."
            )

        name = str(data.get("name") or data.get("fullName") or "").strip()
        if not name:
            raise ValidationError(message="Please enter the tenant's full name.")

        aadhaar_digits = "".join(filter(str.isdigit, str(data.get("aadhaarNumber") or data.get("aadharId") or "")))
        if len(aadhaar_digits) != 12:
            raise ValidationError(message="Please enter a valid 12-digit Aadhaar number.")

        front_image = str(data.get("aadhaarFrontImage") or "").strip()
        if not front_image:
            raise ValidationError(message="Please upload the front side of the Aadhaar card.")
        back_image = str(data.get("aadhaarBackImage") or "").strip()

        raw_rent = data.get("monthlyRent") if data.get("monthlyRent") is not None else data.get("rent")
        try:
            monthly_rent = Decimal(str(raw_rent or "0").replace(",", "").strip())
        except (InvalidOperation, ValueError, TypeError):
            raise ValidationError(message="Please enter a valid monthly rent amount.")
        if monthly_rent <= 0:
            raise ValidationError(message="Monthly rent must be greater than zero.")

        raw_date = str(data.get("checkInDate") or data.get("checkIn") or "").strip()
        check_in_date = None
        for fmt in ("%d/%m/%Y", "%Y-%m-%d", "%d-%m-%Y"):
            try:
                check_in_date = datetime.strptime(raw_date, fmt).date()
                break
            except ValueError:
                continue
        if check_in_date is None:
            check_in_date = timezone.localdate()

        check_in_time = str(data.get("checkInTime") or "").strip()
        floor = str(data.get("floor") or "").strip()
        room_number = str(data.get("roomNumber") or data.get("roomno") or "").strip()
        bed_number = str(data.get("bedNumber") or data.get("bed") or "").strip()
        if bed_number and bed_number.isdigit():
            bed_number = f"Bed {bed_number}"
        raw_ac = str(data.get("roomAcType") or ("AC" if data.get("isAc") else "Non-AC")).strip().upper()
        room_ac_type = (
            TenantJoiningRequest.ACType.AC
            if raw_ac == "AC"
            else TenantJoiningRequest.ACType.NON_AC
        )
        sharing = str(data.get("sharing") or "1 Sharing").strip()

        owner = getattr(request.user, "owner_profile", None) or Owner.objects.filter(user=request.user).first()
        if not owner:
            raise ValidationError(message="Owner profile not found.")

        prop_qs = Property.objects.filter(owner=owner).order_by("-created_at")
        prop_id = str(data.get("propertyId") or "").strip()
        prop_code = str(data.get("propertyCode") or "").strip()
        property_obj = None
        if prop_id:
            try:
                property_obj = prop_qs.filter(id=_uuid.UUID(prop_id)).first()
            except (ValueError, TypeError):
                property_obj = prop_qs.filter(property_code=prop_id).first()
        if not property_obj and prop_code:
            property_obj = prop_qs.filter(property_code=prop_code).first()
        if not property_obj:
            property_obj = prop_qs.first()
        if not property_obj:
            raise ValidationError(message="No property found for this owner. Please add a property first.")

        now = timezone.now()
        with transaction.atomic():
            user = UserRepository.get_by_mobile(mobile)
            if not user:
                user = UserRepository.create_user(
                    mobile=mobile,
                    role=User.Role.TENANT,
                )
            if not user.is_mobile_verified or user.status != User.Status.ACTIVE:
                user.is_mobile_verified = True
                user.status = User.Status.ACTIVE
                user.save(update_fields=["is_mobile_verified", "status", "updated_at"])

            tenant = Tenant.objects.filter(mobile_number=mobile).first()
            if not tenant:
                tenant = Tenant.objects.filter(user=user).first()

            if tenant:
                other_active_stay = find_active_stay_in_other_property(
                    tenant,
                    exclude_property_id=property_obj.id,
                    target_date=check_in_date,
                )
                if other_active_stay:
                    stay_name = (
                        other_active_stay.property.name
                        if other_active_stay.property
                        else "another hostel"
                    )
                    raise ResourceConflictError(
                        message=(
                            f"Tenant is already in {stay_name}. "
                            "Please vacate that hostel before booking or allocating another hostel."
                        )
                    )

            if not tenant:
                tenant = Tenant.objects.create(
                    user=user,
                    mobile_number=mobile,
                    full_name=name,
                    aadhaar_number=aadhaar_digits,
                    current_property_name=property_obj.name,
                    current_room=room_number,
                    current_bed=bed_number,
                    status=Tenant.Status.ACTIVE,
                    is_verified=True,
                )
            else:
                tenant.full_name = name
                tenant.aadhaar_number = aadhaar_digits
                tenant.current_property_name = property_obj.name
                tenant.current_room = room_number
                tenant.current_bed = bed_number
                tenant.status = Tenant.Status.ACTIVE
                tenant.is_verified = True
                tenant.is_deleted = False
                tenant.save(
                    update_fields=[
                        "full_name",
                        "aadhaar_number",
                        "current_property_name",
                        "current_room",
                        "current_bed",
                        "status",
                        "is_verified",
                        "is_deleted",
                        "updated_at",
                    ]
                )

            # Supersede any previous active Approved joining request for the same tenant & property
            TenantJoiningRequest.objects.filter(
                tenant=tenant,
                property=property_obj,
                status=TenantJoiningRequest.Status.APPROVED,
            ).update(status=TenantJoiningRequest.Status.WITHDRAWN, updated_at=now)

            joining_req = TenantJoiningRequest.objects.create(
                tenant=tenant,
                property=property_obj,
                owner=owner,
                category=TenantJoiningRequest.Category.EXISTING_TENANT,
                floor=floor,
                room_number=room_number,
                bed_number=bed_number,
                check_in_date=check_in_date,
                check_in_time=check_in_time,
                room_ac_type=room_ac_type,
                sharing=sharing,
                monthly_rent=monthly_rent,
                status=TenantJoiningRequest.Status.APPROVED,
                aadhaar_number=aadhaar_digits,
                aadhaar_front_image=front_image,
                aadhaar_back_image=back_image,
                id_proof_status=TenantJoiningRequest.IDProofStatus.APPROVED,
                id_proof_submitted_at=now,
                id_proof_reviewed_at=now,
            )

        out = TenantJoiningRequestSerializer(joining_req).data
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data={
                **out,
                "joiningRequestId": str(joining_req.id),
                "tenantId": str(tenant.id),
            },
            meta={"requestId": request_id},
            status_code=status.HTTP_201_CREATED,
        )


__all__ = [
    "OwnerMeView",
    "OwnerPropertiesView",
    "OwnerDataView",
    "OwnerProfileUpdateView",
    "OwnerJoiningRequestListView",
    "OwnerJoiningRequestDetailView",
    "OwnerIDProofReviewView",
    "OwnerScheduledVisitListView",
    "OwnerScheduledVisitDetailView",
    "OwnerIssueListView",
    "OwnerIssueDetailView",
    "OwnerIssueMarkReadView",
    "OwnerStayRequestListView",
    "OwnerStayRequestDetailView",
    "OwnerAnnouncementListCreateView",
    "OwnerAnnouncementDetailView",
    "OwnerTenantDetailsView",
    "OwnerTenantSendOtpView",
    "OwnerTenantVerifyOtpView",
    "OwnerRegisterTenantView",
    "OwnerExpenseListView",
    "OwnerExpenseCreateView",
    "OwnerExpenseUpdateView",
    "OwnerPaymentListView",
    "OwnerPaymentUpdateView",
    "OwnerSendTenantNotificationView",
    "OwnerLegacyVacateListView",
    "OwnerLegacyVacateActionView",
    "OwnerLegacyHostelChangeListView",
    "OwnerLegacyHostelChangeActionView",
]

