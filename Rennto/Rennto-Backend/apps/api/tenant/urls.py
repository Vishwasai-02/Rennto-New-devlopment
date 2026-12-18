"""Routing for Tenant APIs supporting both trailing slash and non-trailing slash."""
from django.urls import path
from apps.api.tenant.views import (
    CashfreeCheckoutPageView,
    CashfreeReturnPageView,
    CashfreeVerifyOrderView,
    CashfreeWebhookView,
    PaymentGatewayConfigView,
    PaymentOrderCreateView,
    RentInvoiceListView,
    TenantAnnouncementListView,
    TenantIDProofUploadView,
    TenantIssueDetailView,
    TenantIssueListCreateView,
    TenantIssueReopenView,
    TenantJoiningRequestView,
    TenantJoiningRequestWithdrawView,
    TenantMeView,
    TenantMoveInPaymentView,
    TenantMyStayView,
    TenantPaymentHistoryView,
    TenantScheduledVisitCancelView,
    TenantScheduledVisitDetailView,
    TenantScheduledVisitListView,
    TenantStayRequestDetailView,
    TenantStayRequestListCreateView,
)

urlpatterns = [
    # Tenant Profile
    path("tenants/me", TenantMeView.as_view(), name="tenant-me"),
    path("tenants/me/", TenantMeView.as_view(), name="tenant-me-slash"),

    # Tenant Active Stay ("My Stay")
    path("tenants/me/stay", TenantMyStayView.as_view(), name="tenant-me-stay"),
    path("tenants/me/stay/", TenantMyStayView.as_view(), name="tenant-me-stay-slash"),

    # Tenant Active Stay Announcements
    path("tenants/me/announcements", TenantAnnouncementListView.as_view(), name="tenant-me-announcements"),
    path("tenants/me/announcements/", TenantAnnouncementListView.as_view(), name="tenant-me-announcements-slash"),

    # Tenant Payment History (persists across vacated stays)
    path("tenants/me/payments", TenantPaymentHistoryView.as_view(), name="tenant-me-payments"),
    path("tenants/me/payments/", TenantPaymentHistoryView.as_view(), name="tenant-me-payments-slash"),

    # Tenant Scheduled Visits
    path("tenants/visits", TenantScheduledVisitListView.as_view(), name="tenant-visits"),
    path("tenants/visits/", TenantScheduledVisitListView.as_view(), name="tenant-visits-slash"),
    path("tenants/me/visits", TenantScheduledVisitListView.as_view(), name="tenant-me-visits"),
    path("tenants/me/visits/", TenantScheduledVisitListView.as_view(), name="tenant-me-visits-slash"),
    path("tenants/visits/<str:visit_id>/cancel", TenantScheduledVisitCancelView.as_view(), name="tenant-visit-cancel"),
    path("tenants/visits/<str:visit_id>/cancel/", TenantScheduledVisitCancelView.as_view(), name="tenant-visit-cancel-slash"),
    path("tenants/visits/<str:visit_id>", TenantScheduledVisitDetailView.as_view(), name="tenant-visit-detail"),
    path("tenants/visits/<str:visit_id>/", TenantScheduledVisitDetailView.as_view(), name="tenant-visit-detail-slash"),
    path("tenants/visits/<str:visit_id>/reschedule", TenantScheduledVisitDetailView.as_view(), name="tenant-visit-reschedule"),
    path("tenants/visits/<str:visit_id>/reschedule/", TenantScheduledVisitDetailView.as_view(), name="tenant-visit-reschedule-slash"),

    # Tenant Joining Requests (Submit & View Own)
    path("tenants/joining-requests", TenantJoiningRequestView.as_view(), name="tenant-joining-requests"),
    path("tenants/joining-requests/", TenantJoiningRequestView.as_view(), name="tenant-joining-requests-slash"),
    path("tenants/joining-requests/<str:request_id>/withdraw", TenantJoiningRequestWithdrawView.as_view(), name="tenant-joining-request-withdraw"),
    path("tenants/joining-requests/<str:request_id>/withdraw/", TenantJoiningRequestWithdrawView.as_view(), name="tenant-joining-request-withdraw-slash"),

    # Tenant Upload ID Proof (Aadhaar Front & Back images)
    path("tenants/joining-requests/<str:request_id>/id-proof", TenantIDProofUploadView.as_view(), name="tenant-joining-request-id-proof"),
    path("tenants/joining-requests/<str:request_id>/id-proof/", TenantIDProofUploadView.as_view(), name="tenant-joining-request-id-proof-slash"),

    # Tenant Move-In Payment (Advance or Full Payment)
    path("tenants/joining-requests/<str:request_id>/pay", TenantMoveInPaymentView.as_view(), name="tenant-joining-request-pay"),
    path("tenants/joining-requests/<str:request_id>/pay/", TenantMoveInPaymentView.as_view(), name="tenant-joining-request-pay-slash"),

    # Tenant Hostel Maintenance Issues
    path("tenants/issues", TenantIssueListCreateView.as_view(), name="tenant-issues"),
    path("tenants/issues/", TenantIssueListCreateView.as_view(), name="tenant-issues-slash"),
    path("tenants/issues/<str:issue_id>", TenantIssueDetailView.as_view(), name="tenant-issue-detail"),
    path("tenants/issues/<str:issue_id>/", TenantIssueDetailView.as_view(), name="tenant-issue-detail-slash"),
    path("tenants/issues/<str:issue_id>/reopen", TenantIssueReopenView.as_view(), name="tenant-issue-reopen"),
    path("tenants/issues/<str:issue_id>/reopen/", TenantIssueReopenView.as_view(), name="tenant-issue-reopen-slash"),

    # Tenant Room Change & Vacate Requests
    path("tenants/stay-requests", TenantStayRequestListCreateView.as_view(), name="tenant-stay-requests"),
    path("tenants/stay-requests/", TenantStayRequestListCreateView.as_view(), name="tenant-stay-requests-slash"),
    path("tenants/stay-requests/<str:request_id>", TenantStayRequestDetailView.as_view(), name="tenant-stay-request-detail"),
    path("tenants/stay-requests/<str:request_id>/", TenantStayRequestDetailView.as_view(), name="tenant-stay-request-detail-slash"),

    # Rent Invoices & Payment Orders (paymentApi compatibility)
    path("rent/invoices", RentInvoiceListView.as_view(), name="rent-invoices"),
    path("rent/invoices/", RentInvoiceListView.as_view(), name="rent-invoices-slash"),
    path("payments/orders", PaymentOrderCreateView.as_view(), name="payment-orders"),
    path("payments/orders/", PaymentOrderCreateView.as_view(), name="payment-orders-slash"),
    path("payments/config", PaymentGatewayConfigView.as_view(), name="payment-config"),
    path("payments/config/", PaymentGatewayConfigView.as_view(), name="payment-config-slash"),
    path("payments/cashfree/verify", CashfreeVerifyOrderView.as_view(), name="cashfree-verify"),
    path("payments/cashfree/verify/", CashfreeVerifyOrderView.as_view(), name="cashfree-verify-slash"),
    path("payments/cashfree/webhook", CashfreeWebhookView.as_view(), name="cashfree-webhook"),
    path("payments/cashfree/webhook/", CashfreeWebhookView.as_view(), name="cashfree-webhook-slash"),
    path("payments/cashfree/checkout/<str:order_id>", CashfreeCheckoutPageView.as_view(), name="cashfree-checkout"),
    path("payments/cashfree/checkout/<str:order_id>/", CashfreeCheckoutPageView.as_view(), name="cashfree-checkout-slash"),
    path("payments/cashfree/return", CashfreeReturnPageView.as_view(), name="cashfree-return"),
    path("payments/cashfree/return/", CashfreeReturnPageView.as_view(), name="cashfree-return-slash"),

    # Alias under bookings/ for bookingApi compatibility
    path("bookings/applications", TenantJoiningRequestView.as_view(), name="tenant-booking-applications"),
    path("bookings/applications/", TenantJoiningRequestView.as_view(), name="tenant-booking-applications-slash"),
    path("bookings", TenantJoiningRequestView.as_view(), name="tenant-bookings"),
    path("bookings/", TenantJoiningRequestView.as_view(), name="tenant-bookings-slash"),
]
