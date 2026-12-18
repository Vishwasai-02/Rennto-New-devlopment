"""API views for the option-based Rennto Support Chat Agent."""
from __future__ import annotations

from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.support.models import SupportTicket
from apps.support.serializers import (
    CreateSupportTicketSerializer,
    SupportNavigateRequestSerializer,
    SupportTicketSerializer,
)
from apps.support.services import (
    build_support_screen,
    create_support_ticket,
    get_authenticated_support_context,
    get_configured_support_phone,
    get_full_catalog_payload,
)
from shared.response import standard_response


class SupportConfigView(APIView):
    """GET /support/config - Returns official support helpline and initial welcome message."""

    permission_classes = [AllowAny]

    @extend_schema(summary="Get Support Configuration & Initial Welcome")
    def get(self, request: Request) -> Response:
        support_phone = get_configured_support_phone()
        req_user_type = str(
            request.query_params.get("userType") or request.query_params.get("user_type") or ""
        ).strip().lower()
        if req_user_type not in ("tenant", "owner") and request.user and request.user.is_authenticated:
            role_val = str(getattr(request.user, "role", "")).strip().upper()
            if role_val == "OWNER":
                req_user_type = "owner"
            elif role_val == "TENANT":
                req_user_type = "tenant"

        if req_user_type in ("tenant", "owner"):
            initial_screen = build_support_screen(
                action="select_user_type",
                user_type=req_user_type,
            )
            initial_screen.pop("back_option", None)
        else:
            initial_screen = build_support_screen(action="init")

        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data={
                "support_phone": support_phone,
                "phone_available": bool(support_phone),
                "tel_uri": f"tel:{support_phone}" if support_phone else None,
                "initial_screen": initial_screen,
            },
            meta={"requestId": request_id},
        )


class SupportCatalogView(APIView):
    """GET /support/catalog - Returns active support categories, questions, and answers from DB."""

    permission_classes = [AllowAny]

    @extend_schema(summary="Get Support Categories, Questions & Answers")
    def get(self, request: Request) -> Response:
        catalog = get_full_catalog_payload()
        user_type = str(request.query_params.get("userType") or request.query_params.get("user_type") or "").strip().lower()
        if user_type in ("tenant", "owner"):
            data = {user_type: catalog.get(user_type, [])}
        else:
            data = catalog
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=data, meta={"requestId": request_id})


class SupportNavigateView(APIView):
    """GET/POST /support/navigate - Option-based structured support chat state machine."""

    permission_classes = [AllowAny]

    def _handle(self, request: Request, raw_data: dict) -> Response:
        serializer = SupportNavigateRequestSerializer(data=raw_data)
        serializer.is_valid(raise_exception=True)
        v = serializer.validated_data
        payload = build_support_screen(
            action=v.get("action") or "init",
            language=v.get("language") or "en",
            user_type=v.get("user_type") or None,
            category_id=v.get("category_id") or None,
            question_id=v.get("question_id") or None,
        )
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=payload, meta={"requestId": request_id})

    @extend_schema(summary="Navigate Support Chat Options (GET)")
    def get(self, request: Request) -> Response:
        return self._handle(request, dict(request.query_params.items()))

    @extend_schema(
        summary="Navigate Support Chat Options (POST)",
        request=SupportNavigateRequestSerializer,
    )
    def post(self, request: Request) -> Response:
        return self._handle(request, request.data if isinstance(request.data, dict) else {})


class SupportContextView(APIView):
    """GET /support/context - Returns authenticated user's own IDs for support ticket pre-fill."""

    permission_classes = [IsAuthenticated]

    @extend_schema(summary="Get Authenticated User Support Context")
    def get(self, request: Request) -> Response:
        user_type = request.query_params.get("userType") or request.query_params.get("user_type")
        data = get_authenticated_support_context(request.user, user_type)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=data, meta={"requestId": request_id})


class SupportTicketListCreateView(APIView):
    """
    GET /support/tickets - List authenticated user's own support tickets.
    POST /support/tickets - Create a new support ticket and return its confirmed reference.
    """

    def get_permissions(self):
        if self.request.method == "GET":
            return [IsAuthenticated()]
        return [AllowAny()]

    @extend_schema(summary="List My Support Tickets", responses={200: SupportTicketSerializer(many=True)})
    def get(self, request: Request) -> Response:
        tickets = SupportTicket.objects.filter(user=request.user).order_by("-created_at")[:50]
        serializer = SupportTicketSerializer(tickets, many=True)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=serializer.data, meta={"requestId": request_id})

    @extend_schema(
        summary="Submit Support Ticket",
        request=CreateSupportTicketSerializer,
        responses={201: SupportTicketSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = CreateSupportTicketSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ticket = create_support_ticket(user=request.user, validated_data=serializer.validated_data)
        out = SupportTicketSerializer(ticket)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data=out.data,
            meta={"requestId": request_id},
            status_code=status.HTTP_201_CREATED,
        )

