"""API views for Property CRUD operations with Idempotency and Resource Ownership enforcement."""
from __future__ import annotations

import uuid as _uuid
from django.db.models import Prefetch, Q
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.identity.permissions import IsOwner
from apps.properties.models import Property
from apps.properties.interfaces.serializers import (
    CreatePropertyRequestSerializer,
    PropertyResponseSerializer,
    UpdatePropertyRequestSerializer,
    build_property_serializer_context,
)
from apps.properties.application.use_cases import (
    create_property_use_case,
    delete_property_use_case,
    get_property_by_id_use_case,
    update_property_use_case,
)
from apps.tenants.models import TenantJoiningRequest
from shared.exceptions import ResourceNotFoundError
from shared.idempotency import handle_idempotency
from shared.pagination import StandardPagination
from shared.response import standard_response


class PropertyListCreateView(APIView):
    """
    GET /properties - List properties for Tenants / public browsing.
    POST /properties - Create new property under authenticated owner.
    """
    serializer_class = CreatePropertyRequestSerializer

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsAuthenticated(), IsOwner()]
        return [AllowAny()]

    @extend_schema(
        summary="List Properties",
        description="Public/Tenant listing of available properties with filtering.",
        responses={200: PropertyResponseSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        qs = (
            Property.objects.select_related("owner")
            .prefetch_related(
                "building_floors__floor_rooms",
                Prefetch(
                    "joining_requests",
                    queryset=TenantJoiningRequest.objects.filter(status="Approved")
                    .select_related("tenant")
                    .order_by("-updated_at", "-created_at"),
                    to_attr="_prefetched_approved_requests",
                ),
            )
            .all()
        )

        is_owner_user = request.user.is_authenticated and getattr(request.user, "role", "").upper() == "OWNER"
        status_param = request.query_params.get("status")
        if not is_owner_user:
            qs = qs.filter(status=Property.Status.ACTIVE)
        elif status_param:
            qs = qs.filter(status=status_param.upper())
        else:
            qs = qs.exclude(status=Property.Status.REJECTED)

        stay_type = request.query_params.get("stayType") or request.query_params.get("stay_type")
        if stay_type and stay_type.lower() != "all":
            qs = qs.filter(stay_type__iexact=stay_type)

        property_type = request.query_params.get("propertyType") or request.query_params.get("property_type")
        if property_type and property_type.lower() != "all":
            qs = qs.filter(property_type__iexact=property_type)

        search = request.query_params.get("q") or request.query_params.get("search")
        if search:
            qs = qs.filter(
                Q(name__icontains=search)
                | Q(location_name__icontains=search)
                | Q(city__icontains=search)
            )

        owner_param = (
            request.query_params.get("owner")
            or request.query_params.get("owner_id")
            or request.query_params.get("ownerMobile")
            or request.query_params.get("owner_mobile")
        )
        if owner_param:
            digits = "".join(filter(str.isdigit, str(owner_param)))[-10:]
            owner_q = Q(owner_id=owner_param) | Q(owner__mobile_number=owner_param)
            if digits:
                owner_q |= Q(owner__mobile_number__endswith=digits)
            qs = qs.filter(owner_q)

        prop_id_param = (
            request.query_params.get("property_id")
            or request.query_params.get("id")
            or request.query_params.get("propertyCode")
        )
        if prop_id_param:
            try:
                _uuid.UUID(str(prop_id_param))
                qs = qs.filter(Q(id=prop_id_param) | Q(property_code=prop_id_param))
            except (ValueError, TypeError, AttributeError):
                qs = qs.filter(property_code=prop_id_param)

        paginator = StandardPagination()
        page = paginator.paginate_queryset(qs, request, view=self)
        target = page if page is not None else list(qs)
        serializer = PropertyResponseSerializer(
            target,
            many=True,
            context=build_property_serializer_context(target),
        )
        if page is not None:
            return paginator.get_paginated_response(serializer.data)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data=serializer.data,
            meta={"requestId": request_id, "count": len(serializer.data)},
        )

    @extend_schema(
        summary="Create Property",
        description="Create a new property under authenticated owner with human-readable code. Supports Idempotency-Key header.",
        request=CreatePropertyRequestSerializer,
        responses={201: PropertyResponseSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = CreatePropertyRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        def _execute():
            property_obj = create_property_use_case(
                owner_mobile=request.user.mobile,
                data=serializer.validated_data,
            )
            out_serializer = PropertyResponseSerializer(property_obj)
            request_id = getattr(request, "request_id", "req_unknown")
            return standard_response(
                data=out_serializer.data,
                meta={"requestId": request_id},
                status_code=status.HTTP_201_CREATED,
            )

        return handle_idempotency(request, _execute)


class PropertyDetailView(APIView):
    """
    GET /properties/{propertyId} - Retrieve property details (Public / Tenant / Owner).
    PATCH, DELETE /properties/{propertyId} - Update or delete property (Owner only).
    """
    serializer_class = UpdatePropertyRequestSerializer

    def get_permissions(self):
        if self.request.method in ("PATCH", "DELETE"):
            return [IsAuthenticated(), IsOwner()]
        return [AllowAny()]

    @extend_schema(
        summary="Get Property Details",
        description="Retrieve details of a property by ID.",
        responses={200: PropertyResponseSerializer},
    )
    def get(self, request: Request, property_id: str) -> Response:
        if request.user.is_authenticated and getattr(request.user, "role", "") == "OWNER":
            property_obj = get_property_by_id_use_case(
                owner_mobile=request.user.mobile,
                property_id=str(property_id),
            )
        else:
            is_valid_uuid = False
            try:
                _uuid.UUID(str(property_id))
                is_valid_uuid = True
            except (ValueError, TypeError, AttributeError):
                is_valid_uuid = False

            qs = (
                Property.objects.filter(status=Property.Status.ACTIVE)
                .select_related("owner")
                .prefetch_related("building_floors__floor_rooms")
            )
            owner_param = (
                request.query_params.get("owner")
                or request.query_params.get("owner_id")
                or request.query_params.get("ownerMobile")
                or request.query_params.get("owner_mobile")
            )
            if owner_param:
                digits = "".join(filter(str.isdigit, str(owner_param)))[-10:]
                owner_q = Q(owner_id=owner_param) | Q(owner__mobile_number=owner_param)
                if digits:
                    owner_q |= Q(owner__mobile_number__endswith=digits)
                qs = qs.filter(owner_q)

            filter_q = Q(id=property_id) if is_valid_uuid else Q(property_code=property_id)
            property_obj = qs.filter(filter_q).first()
            if not property_obj:
                raise ResourceNotFoundError(message=f"Property '{property_id}' not found.")

        serializer = PropertyResponseSerializer(property_obj)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=serializer.data, meta={"requestId": request_id})

    @extend_schema(
        summary="Update Property",
        description="Update property details (enforces resource ownership).",
        request=UpdatePropertyRequestSerializer,
        responses={200: PropertyResponseSerializer},
    )
    def patch(self, request: Request, property_id: str) -> Response:
        serializer = UpdatePropertyRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated_property = update_property_use_case(
            owner_mobile=request.user.mobile,
            property_id=str(property_id),
            data=serializer.validated_data,
        )
        out_serializer = PropertyResponseSerializer(updated_property)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out_serializer.data, meta={"requestId": request_id})

    @extend_schema(
        summary="Delete Property",
        description="Delete a property (only allowed while in DRAFT status).",
    )
    def delete(self, request: Request, property_id: str) -> Response:
        result = delete_property_use_case(
            owner_mobile=request.user.mobile,
            property_id=str(property_id),
        )
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})
