"""API views for Tenant profile, joining requests, ID proof upload, and move-in payment."""
from __future__ import annotations

from django.conf import settings
from django.http import HttpResponse
from drf_spectacular.utils import extend_schema
from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.identity.permissions import IsTenant
from apps.bookings.application.scheduled_visits import (
    cancel_tenant_scheduled_visit_use_case,
    create_scheduled_visit_use_case,
    get_tenant_scheduled_visits_use_case,
    reschedule_tenant_scheduled_visit_use_case,
)
from apps.tenants.application.issues import (
    create_tenant_issue_use_case,
    delete_tenant_issue_use_case,
    get_tenant_issues_use_case,
    reopen_tenant_issue_use_case,
)
from apps.tenants.application.stay_requests import (
    create_tenant_stay_request_use_case,
    delete_tenant_stay_request_use_case,
    get_tenant_stay_requests_use_case,
)
from apps.tenants.interfaces.stay_request_serializers import (
    CreateTenantStayRequestSerializer,
    TenantStayRequestSerializer,
)
from apps.tenants.serializers import (
    CreateScheduledVisitSerializer,
    CreateTenantIssueSerializer,
    CreateTenantJoiningRequestSerializer,
    ProcessMoveInPaymentSerializer,
    SubmitTenantIDProofSerializer,
    TenantIssueSerializer,
    TenantJoiningRequestSerializer,
    TenantProfileSerializer,
    TenantScheduledVisitSerializer,
    UpdateTenantProfileSerializer,
)
from apps.tenants.services import (
    create_tenant_joining_request_use_case,
    get_tenant_active_stay_use_case,
    get_tenant_joining_requests_use_case,
    get_tenant_profile_use_case,
    process_move_in_payment_use_case,
    submit_tenant_id_proof_use_case,
    update_tenant_profile_use_case,
    withdraw_tenant_joining_request_use_case,
)
from apps.properties.application.announcements import list_tenant_announcements_use_case
from apps.payments.application.use_cases import get_tenant_payment_history_use_case
from shared.response import standard_response


class TenantMeView(APIView):
    """GET, PATCH /tenants/me - Tenant profile management."""
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(summary="Get Tenant Profile", responses={200: TenantProfileSerializer})
    def get(self, request: Request) -> Response:
        tenant = get_tenant_profile_use_case(request.user)
        serializer = TenantProfileSerializer(tenant)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=serializer.data, meta={"requestId": request_id})

    @extend_schema(
        summary="Update Tenant Profile",
        request=UpdateTenantProfileSerializer,
        responses={200: TenantProfileSerializer},
    )
    def patch(self, request: Request) -> Response:
        serializer = UpdateTenantProfileSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated_tenant = update_tenant_profile_use_case(request.user, serializer.validated_data)
        out_serializer = TenantProfileSerializer(updated_tenant)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out_serializer.data, meta={"requestId": request_id})


class TenantJoiningRequestView(APIView):
    """
    POST: Tenant submits a new Request to Join.
    GET: Tenant retrieves their submitted joining requests.
    """
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(
        summary="Submit Request to Join",
        request=CreateTenantJoiningRequestSerializer,
        responses={201: TenantJoiningRequestSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = CreateTenantJoiningRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        joining_req = create_tenant_joining_request_use_case(request.user, serializer.validated_data)
        out = TenantJoiningRequestSerializer(joining_req)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data=out.data,
            meta={"requestId": request_id},
            status_code=status.HTTP_201_CREATED,
        )

    @extend_schema(
        summary="List My Joining Requests",
        responses={200: TenantJoiningRequestSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        status_param = request.query_params.get("status")
        requests_qs = get_tenant_joining_requests_use_case(request.user, status=status_param)
        from shared.pagination import StandardPagination
        return StandardPagination.paginate_and_respond(
            request, requests_qs, TenantJoiningRequestSerializer, view=self
        )


class TenantJoiningRequestWithdrawView(APIView):
    """POST /tenants/joining-requests/<request_id>/withdraw/ - Tenant withdraws pending request."""
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(
        summary="Withdraw Tenant Joining Request",
        responses={200: TenantJoiningRequestSerializer},
    )
    def post(self, request: Request, request_id: str) -> Response:
        withdrawn = withdraw_tenant_joining_request_use_case(
            user=request.user,
            request_id=request_id,
        )
        out = TenantJoiningRequestSerializer(withdrawn)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})


class TenantIDProofUploadView(APIView):
    """
    POST /tenants/joining-requests/<request_id>/id-proof/
    Tenant uploads Aadhaar front and back documents after owner accepts request.
    """
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(
        summary="Submit Tenant ID Proof (Aadhaar Front & Back)",
        request=SubmitTenantIDProofSerializer,
        responses={200: TenantJoiningRequestSerializer},
    )
    def post(self, request: Request, request_id: str) -> Response:
        serializer = SubmitTenantIDProofSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = submit_tenant_id_proof_use_case(
            user=request.user,
            request_id=request_id,
            aadhaar_number=serializer.validated_data["normalized_aadhaar_number"],
            aadhaar_front_image=serializer.validated_data["normalized_front_image"],
            aadhaar_back_image=serializer.validated_data["normalized_back_image"],
        )
        out = TenantJoiningRequestSerializer(updated)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})


class TenantMoveInPaymentView(APIView):
    """
    POST /tenants/joining-requests/<request_id>/pay/
    Process advance or full payment for an approved joining request after ID proof is verified.
    """
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(
        summary="Process Move-In Payment for Joining Request",
        request=ProcessMoveInPaymentSerializer,
        responses={200: TenantJoiningRequestSerializer},
    )
    def post(self, request: Request, request_id: str) -> Response:
        serializer = ProcessMoveInPaymentSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        updated = process_move_in_payment_use_case(
            user=request.user,
            request_id=request_id,
            payment_type=serializer.validated_data["normalized_payment_type"],
            paid_amount=serializer.validated_data["normalized_paid_amount"],
            transaction_id=serializer.validated_data.get("normalized_transaction_id", ""),
            payment_proof_image=serializer.validated_data.get("normalized_payment_proof", ""),
        )
        out = TenantJoiningRequestSerializer(updated)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})


class TenantMyStayView(APIView):
    """
    GET /tenants/me/stay/
    Returns the tenant's active registered stay details (hostel, room, bed, rent, facilities, warden, images).
    """
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(
        summary="Get Active Stay Details",
        responses={200: TenantJoiningRequestSerializer},
    )
    def get(self, request: Request) -> Response:
        from apps.core.cache_utils import cached_get_or_set, tenant_stay_cache_key

        def _load_stay():
            active_stay = get_tenant_active_stay_use_case(request.user)
            if not active_stay:
                return {"hasActiveStay": False, "hasAllottedRoom": False, "stay": None}
            serializer = TenantJoiningRequestSerializer(active_stay)
            is_approved = active_stay.status == "Approved"
            has_allotted_room = bool(
                is_approved and (
                    active_stay.room_number or
                    active_stay.bed_number
                )
            )
            return {
                "hasActiveStay": is_approved and has_allotted_room,
                "hasAllottedRoom": has_allotted_room,
                "stay": serializer.data,
                **serializer.data,
            }

        data = cached_get_or_set(tenant_stay_cache_key(request.user.id), _load_stay, timeout=20)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=data, meta={"requestId": request_id_val})


class TenantScheduledVisitListView(APIView):
    """
    POST, GET /tenants/visits/
    Schedule a new property visit (open to tenants and prospects) or list existing visits for authenticated tenant.
    """
    permission_classes = [AllowAny]

    @extend_schema(
        summary="Schedule Property Visit",
        request=CreateScheduledVisitSerializer,
        responses={201: TenantScheduledVisitSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = CreateScheduledVisitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        user = request.user if request.user and request.user.is_authenticated else None
        visit = create_scheduled_visit_use_case(user=user, data=serializer.validated_data)
        out = TenantScheduledVisitSerializer(visit)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data=out.data,
            meta={"requestId": request_id_val},
            status_code=status.HTTP_201_CREATED,
        )

    @extend_schema(
        summary="List Tenant Scheduled Visits",
        responses={200: TenantScheduledVisitSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        if not request.user or not request.user.is_authenticated:
            return standard_response(data=[], meta={"requestId": getattr(request, "request_id", "req_unknown")})

        status_param = request.query_params.get("status")
        visits = get_tenant_scheduled_visits_use_case(user=request.user, status=status_param)
        from shared.pagination import StandardPagination
        return StandardPagination.paginate_and_respond(
            request, visits, TenantScheduledVisitSerializer, view=self
        )


class TenantScheduledVisitCancelView(APIView):
    """
    POST /tenants/visits/<visit_id>/cancel/
    Tenant cancels their scheduled visit.
    """
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(
        summary="Cancel Scheduled Visit",
        responses={200: TenantScheduledVisitSerializer},
    )
    def post(self, request: Request, visit_id: str) -> Response:
        reason = request.data.get("reason", "")
        visit = cancel_tenant_scheduled_visit_use_case(user=request.user, visit_id=visit_id, reason=reason)
        out = TenantScheduledVisitSerializer(visit)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})


class TenantScheduledVisitDetailView(APIView):
    """
    PATCH, POST /tenants/visits/<visit_id>/reschedule/
    Tenant reschedules their scheduled visit to a new date and time slot.
    """
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(
        summary="Reschedule Scheduled Visit",
        request=CreateScheduledVisitSerializer,
        responses={200: TenantScheduledVisitSerializer},
    )
    def patch(self, request: Request, visit_id: str) -> Response:
        serializer = CreateScheduledVisitSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        visit = reschedule_tenant_scheduled_visit_use_case(
            user=request.user,
            visit_id=visit_id,
            data=serializer.validated_data,
        )
        out = TenantScheduledVisitSerializer(visit)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})

    def post(self, request: Request, visit_id: str) -> Response:
        return self.patch(request, visit_id)


class TenantIssueListCreateView(APIView):
    """
    GET, POST /tenants/issues/
    Joined tenant lists their raised issues or raises a new hostel issue to their hostel's owner.
    """
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(
        summary="List Tenant Raised Issues",
        responses={200: TenantIssueSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        status_param = request.query_params.get("status")
        issues = get_tenant_issues_use_case(request.user, status=status_param)
        from shared.pagination import StandardPagination
        return StandardPagination.paginate_and_respond(
            request, issues, TenantIssueSerializer, view=self
        )

    @extend_schema(
        summary="Raise New Hostel Issue",
        request=CreateTenantIssueSerializer,
        responses={201: TenantIssueSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = CreateTenantIssueSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        issue = create_tenant_issue_use_case(request.user, serializer.validated_data)
        from apps.core.realtime import mark_live_event_updated
        mark_live_event_updated()
        out = TenantIssueSerializer(issue)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data=out.data,
            meta={"requestId": request_id_val},
            status_code=status.HTTP_201_CREATED,
        )


class TenantIssueDetailView(APIView):
    """DELETE /tenants/issues/<issue_id>/ - Withdraw a raised issue."""
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(summary="Delete Tenant Issue")
    def delete(self, request: Request, issue_id: str) -> Response:
        delete_tenant_issue_use_case(request.user, issue_id)
        from apps.core.realtime import mark_live_event_updated
        mark_live_event_updated()
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data={"deleted": True, "id": issue_id},
            meta={"requestId": request_id_val},
        )


class TenantIssueReopenView(APIView):
    """POST, PATCH /tenants/issues/<issue_id>/reopen/ - Reopen a resolved issue within 1 hour."""
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(summary="Reopen Resolved Tenant Issue", responses={200: TenantIssueSerializer})
    def post(self, request: Request, issue_id: str) -> Response:
        reopened = reopen_tenant_issue_use_case(request.user, issue_id)
        from apps.core.realtime import mark_live_event_updated
        mark_live_event_updated()
        out = TenantIssueSerializer(reopened)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=out.data, meta={"requestId": request_id_val})

    def patch(self, request: Request, issue_id: str) -> Response:
        return self.post(request, issue_id)


class TenantStayRequestListCreateView(APIView):
    """
    GET, POST /tenants/stay-requests/
    Joined tenant lists their Room Change / Vacate Notice requests or submits one to owner.
    """
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(
        summary="List Tenant Stay Requests",
        responses={200: TenantStayRequestSerializer(many=True)},
    )
    def get(self, request: Request) -> Response:
        stay_requests = get_tenant_stay_requests_use_case(request.user)
        from shared.pagination import StandardPagination
        return StandardPagination.paginate_and_respond(
            request, stay_requests, TenantStayRequestSerializer, view=self
        )

    @extend_schema(
        summary="Create Tenant Stay Request (Room Change / Vacate Notice)",
        request=CreateTenantStayRequestSerializer,
        responses={201: TenantStayRequestSerializer},
    )
    def post(self, request: Request) -> Response:
        serializer = CreateTenantStayRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        stay_req = create_tenant_stay_request_use_case(request.user, serializer.validated_data)
        out = TenantStayRequestSerializer(stay_req)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data=out.data,
            meta={"requestId": request_id_val},
            status_code=status.HTTP_201_CREATED,
        )


class TenantStayRequestDetailView(APIView):
    """DELETE /tenants/stay-requests/<request_id>/ - Withdraw pending stay request."""
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(summary="Withdraw Tenant Stay Request")
    def delete(self, request: Request, request_id: str) -> Response:
        delete_tenant_stay_request_use_case(request.user, request_id)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data={"deleted": True, "id": request_id},
            meta={"requestId": request_id_val},
        )


class TenantAnnouncementListView(APIView):
    """GET /tenants/me/announcements/ - Active stay announcements from the property owner."""
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(summary="List Tenant Active Stay Announcements")
    def get(self, request: Request) -> Response:
        items = list_tenant_announcements_use_case(request.user)
        from shared.pagination import StandardPagination
        return StandardPagination.paginate_and_respond(request, items, view=self)


class TenantPaymentHistoryView(APIView):
    """GET /tenants/me/payments/ - Durable payment history including vacated stays."""
    permission_classes = [IsAuthenticated, IsTenant]

    @extend_schema(summary="List Tenant Payment History")
    def get(self, request: Request) -> Response:
        items = get_tenant_payment_history_use_case(request.user)
        from shared.pagination import StandardPagination
        return StandardPagination.paginate_and_respond(request, items, view=self)


class RentInvoiceListView(APIView):
    """GET /rent/invoices/ - Paginated rent & move-in invoices for authenticated user."""
    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        from apps.owners.application.expenses_and_payments import list_rent_invoices_use_case
        from shared.pagination import StandardPagination
        invoices = list_rent_invoices_use_case(request.user)
        return StandardPagination.paginate_and_respond(request, invoices, view=self)


class PaymentOrderCreateView(APIView):
    """POST /payments/orders/ - Create a payment order for a tenant."""
    permission_classes = [IsAuthenticated, IsTenant]

    def post(self, request: Request) -> Response:
        from apps.owners.application.expenses_and_payments import create_payment_order_use_case
        payload = dict(request.data) if hasattr(request.data, "items") else {}
        if not payload.get("returnUrl") and not payload.get("return_url"):
            payload["returnUrl"] = request.build_absolute_uri("/api/v1/payments/cashfree/return/?order_id={order_id}")
        order = create_payment_order_use_case(request.user, payload)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=order, status_code=status.HTTP_201_CREATED, meta={"requestId": request_id_val})


class PaymentGatewayConfigView(APIView):
    """GET /payments/config/ - Active Cashfree payment gateway configuration."""
    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(
            data={
                "gateway": "CASHFREE",
                "environment": getattr(settings, "CASHFREE_ENV", "sandbox"),
            },
            status_code=status.HTTP_200_OK,
            meta={"requestId": request_id_val},
        )


class CashfreeVerifyOrderView(APIView):
    """POST /payments/cashfree/verify/ - Verify a Cashfree payment order."""
    permission_classes = [IsAuthenticated, IsTenant]

    def post(self, request: Request) -> Response:
        from apps.payments.application.use_cases import verify_cashfree_order_use_case
        order_id = request.data.get("orderId") or request.data.get("order_id") or ""
        result = verify_cashfree_order_use_case(request.user, order_id)
        request_id_val = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, status_code=status.HTTP_200_OK, meta={"requestId": request_id_val})


class CashfreeWebhookView(APIView):
    """POST /payments/cashfree/webhook/ - Cashfree PG v2023-08-01 webhook receiver."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def post(self, request: Request) -> Response:
        from apps.payments.application.use_cases import process_cashfree_webhook_use_case
        result = process_cashfree_webhook_use_case(request.body, dict(request.headers))
        return Response(result, status=status.HTTP_200_OK)


class CashfreeCheckoutPageView(APIView):
    """GET /payments/cashfree/checkout/<order_id>/ - Hosted Cashfree JS v3 checkout page."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request: Request, order_id: str) -> HttpResponse:
        from apps.payments.models import PaymentOrder
        order = PaymentOrder.objects.filter(order_id=order_id).first()
        if not order or not order.payment_session_id:
            return HttpResponse("<h3>Payment order not found or session expired.</h3>", status=404)
        env_mode = "production" if getattr(settings, "CASHFREE_ENV", "sandbox") in ("prod", "production") else "sandbox"
        html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Rennto - Cashfree Checkout</title>
  <script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
  <style>
    body {{ font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #F8FAFC; color: #1E293B; }}
    .card {{ background: #fff; padding: 28px; border-radius: 16px; box-shadow: 0 10px 30px rgba(15,23,42,0.08); text-align: center; max-width: 360px; width: 90%; }}
    .amt {{ font-size: 28px; font-weight: 800; color: #4F46E5; margin: 8px 0 16px; }}
    .btn {{ background: #4F46E5; color: #fff; border: none; border-radius: 10px; padding: 12px 20px; font-size: 15px; font-weight: 700; cursor: pointer; width: 100%; }}
  </style>
</head>
<body>
  <div class="card">
    <h2 style="margin:0 0 6px;">Rennto Secure Pay</h2>
    <p style="margin:0;color:#64748B;font-size:13px;">Order: {order.order_id}</p>
    <div class="amt">&#8377;{order.expected_amount}</div>
    <button id="payBtn" class="btn">Launching Cashfree...</button>
  </div>
  <script>
    const cashfree = Cashfree({{ mode: "{env_mode}" }});
    function launch() {{
      cashfree.checkout({{
        paymentSessionId: "{order.payment_session_id}",
        redirectTarget: "_self"
      }});
    }}
    document.getElementById("payBtn").addEventListener("click", launch);
    window.addEventListener("load", launch);
  </script>
</body>
</html>"""
        return HttpResponse(html, content_type="text/html")


class CashfreeReturnPageView(APIView):
    """GET /payments/cashfree/return/?order_id=... - Verify Cashfree payment on redirect & show receipt."""
    permission_classes = [AllowAny]
    authentication_classes = []

    def get(self, request: Request) -> HttpResponse:
        from apps.payments.models import PaymentOrder
        from apps.payments.application.use_cases import verify_cashfree_order_use_case

        order_id = str(request.query_params.get("order_id") or "").strip()
        if not order_id:
            return HttpResponse("<h3>Missing order_id.</h3>", status=400)

        order = PaymentOrder.objects.select_related("tenant__user").filter(order_id=order_id).first()
        if not order:
            return HttpResponse("<h3>Payment order not found.</h3>", status=404)

        result: dict = {}
        error_msg = ""
        try:
            if order.tenant and order.tenant.user:
                result = verify_cashfree_order_use_case(order.tenant.user, order_id)
        except Exception as exc:
            error_msg = str(exc)

        is_paid = str(result.get("status") or order.status).upper() == "PAID"
        pd = result.get("paymentDetails") or {}
        td = result.get("tenantDetails") or {}
        title = "Payment Successful!" if is_paid else "Payment Pending"
        color = "#16A34A" if is_paid else "#D97706"
        html = f"""<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Rennto - {title}</title>
  <style>
    body {{ font-family: system-ui, -apple-system, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; margin: 0; background: #F8FAFC; color: #1E293B; }}
    .card {{ background: #fff; padding: 28px; border-radius: 16px; box-shadow: 0 10px 30px rgba(15,23,42,0.08); max-width: 380px; width: 90%; }}
    h2 {{ margin: 0 0 8px; color: {color}; text-align: center; }}
    .row {{ display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #F1F5F9; font-size: 14px; }}
    .lbl {{ color: #64748B; }}
    .val {{ font-weight: 700; color: #0F172A; }}
    .note {{ margin-top: 18px; text-align: center; color: #475569; font-size: 13px; }}
  </style>
</head>
<body>
  <div class="card">
    <h2>{title}</h2>
    <div class="row"><span class="lbl">Order ID</span><span class="val">{order.order_id}</span></div>
    <div class="row"><span class="lbl">Transaction ID</span><span class="val">{pd.get("transactionId", "-")}</span></div>
    <div class="row"><span class="lbl">Amount Paid</span><span class="val">&#8377;{pd.get("amount", order.expected_amount)}</span></div>
    <div class="row"><span class="lbl">Tenant</span><span class="val">{td.get("tenantName", "-")}</span></div>
    <div class="row"><span class="lbl">Property</span><span class="val">{td.get("propertyName", "-")}</span></div>
    <div class="row"><span class="lbl">Next Due Date</span><span class="val">{pd.get("nextDueDateDisplay", "-")}</span></div>
    {f'<p class="note" style="color:#DC2626;">{error_msg}</p>' if error_msg else '<p class="note">You can now return to the Rennto app.</p>'}
  </div>
</body>
</html>"""
        return HttpResponse(html, content_type="text/html")


__all__ = [
    "TenantMeView",
    "TenantMyStayView",
    "TenantJoiningRequestView",
    "TenantJoiningRequestWithdrawView",
    "TenantIDProofUploadView",
    "TenantMoveInPaymentView",
    "TenantScheduledVisitListView",
    "TenantScheduledVisitCancelView",
    "TenantScheduledVisitDetailView",
    "TenantIssueListCreateView",
    "TenantIssueDetailView",
    "TenantStayRequestListCreateView",
    "TenantStayRequestDetailView",
    "TenantAnnouncementListView",
    "TenantPaymentHistoryView",
    "RentInvoiceListView",
    "PaymentOrderCreateView",
    "PaymentGatewayConfigView",
    "CashfreeVerifyOrderView",
    "CashfreeWebhookView",
    "CashfreeCheckoutPageView",
    "CashfreeReturnPageView",
]

