"""Routing for Owner APIs supporting both trailing slash and non-trailing slash."""
from django.urls import path
from apps.api.owner.views import (
    OwnerAnnouncementDetailView,
    OwnerAnnouncementListCreateView,
    OwnerDataView,
    OwnerExpenseCreateView,
    OwnerExpenseListView,
    OwnerExpenseUpdateView,
    OwnerIDProofReviewView,
    OwnerIssueDetailView,
    OwnerIssueListView,
    OwnerIssueMarkReadView,
    OwnerJoiningRequestDetailView,
    OwnerJoiningRequestListView,
    OwnerLegacyHostelChangeActionView,
    OwnerLegacyHostelChangeListView,
    OwnerLegacyVacateActionView,
    OwnerLegacyVacateListView,
    OwnerMeView,
    OwnerPaymentListView,
    OwnerPaymentUpdateView,
    OwnerProfileUpdateView,
    OwnerPropertiesView,
    OwnerScheduledVisitDetailView,
    OwnerScheduledVisitListView,
    OwnerSendTenantNotificationView,
    OwnerStayRequestDetailView,
    OwnerStayRequestListView,
    OwnerRegisterTenantView,
    OwnerTenantDetailsView,
    OwnerTenantSendOtpView,
    OwnerTenantVerifyOtpView,
)

urlpatterns = [
    path("owners/me", OwnerMeView.as_view(), name="owner-me"),
    path("owners/me/", OwnerMeView.as_view(), name="owner-me-slash"),
    path("owners/me/properties", OwnerPropertiesView.as_view(), name="owner-properties-list"),
    path("owners/me/properties/", OwnerPropertiesView.as_view(), name="owner-properties-list-slash"),
    # Compatibility routes for mobile owner screens
    path("owner_data", OwnerDataView.as_view(), name="owner-data-me"),
    path("owner_data/", OwnerDataView.as_view(), name="owner-data-me-slash"),
    path("owner_data/<str:phone>", OwnerDataView.as_view(), name="owner-data"),
    path("owner_data/<str:phone>/", OwnerDataView.as_view(), name="owner-data-slash"),
    path("owner_profile_update", OwnerProfileUpdateView.as_view(), name="owner-profile-update-me"),
    path("owner_profile_update/", OwnerProfileUpdateView.as_view(), name="owner-profile-update-me-slash"),
    path("owner_profile_update/<str:phone>", OwnerProfileUpdateView.as_view(), name="owner-profile-update"),
    path("owner_profile_update/<str:phone>/", OwnerProfileUpdateView.as_view(), name="owner-profile-update-slash"),

    # Owner Scheduled Visits (Prospect Property Walk-Throughs)
    path("owners/visits", OwnerScheduledVisitListView.as_view(), name="owner-visits"),
    path("owners/visits/", OwnerScheduledVisitListView.as_view(), name="owner-visits-slash"),
    path("owners/me/visits", OwnerScheduledVisitListView.as_view(), name="owner-me-visits"),
    path("owners/me/visits/", OwnerScheduledVisitListView.as_view(), name="owner-me-visits-slash"),
    path("owners/visits/<str:visit_id>", OwnerScheduledVisitDetailView.as_view(), name="owner-visit-detail"),
    path("owners/visits/<str:visit_id>/", OwnerScheduledVisitDetailView.as_view(), name="owner-visit-detail-slash"),
    path("owners/visits/<str:visit_id>/status", OwnerScheduledVisitDetailView.as_view(), name="owner-visit-status"),
    path("owners/visits/<str:visit_id>/status/", OwnerScheduledVisitDetailView.as_view(), name="owner-visit-status-slash"),

    # Owner Service Desk - New Tenant Joining Requests
    path("owners/joining-requests", OwnerJoiningRequestListView.as_view(), name="owner-joining-requests"),
    path("owners/joining-requests/", OwnerJoiningRequestListView.as_view(), name="owner-joining-requests-slash"),
    path("owners/me/joining-requests", OwnerJoiningRequestListView.as_view(), name="owner-me-joining-requests"),
    path("owners/me/joining-requests/", OwnerJoiningRequestListView.as_view(), name="owner-me-joining-requests-slash"),
    path("owners/joining-requests/<str:request_id>/status", OwnerJoiningRequestDetailView.as_view(), name="owner-joining-request-status"),
    path("owners/joining-requests/<str:request_id>/status/", OwnerJoiningRequestDetailView.as_view(), name="owner-joining-request-status-slash"),
    # Owner Review ID Proof
    path("owners/joining-requests/<str:request_id>/id-proof", OwnerIDProofReviewView.as_view(), name="owner-joining-request-id-proof"),
    path("owners/joining-requests/<str:request_id>/id-proof/", OwnerIDProofReviewView.as_view(), name="owner-joining-request-id-proof-slash"),
    path("owners/joining-requests/<str:request_id>/<str:action>", OwnerJoiningRequestDetailView.as_view(), name="owner-joining-request-action"),
    path("owners/joining-requests/<str:request_id>/<str:action>/", OwnerJoiningRequestDetailView.as_view(), name="owner-joining-request-action-slash"),

    # Owner Service Desk - Hostel Maintenance Issues
    path("owners/issues", OwnerIssueListView.as_view(), name="owner-issues"),
    path("owners/issues/", OwnerIssueListView.as_view(), name="owner-issues-slash"),
    path("owners/me/issues", OwnerIssueListView.as_view(), name="owner-me-issues"),
    path("owners/me/issues/", OwnerIssueListView.as_view(), name="owner-me-issues-slash"),
    path("owners/issues/mark-read", OwnerIssueMarkReadView.as_view(), name="owner-issues-mark-read"),
    path("owners/issues/mark-read/", OwnerIssueMarkReadView.as_view(), name="owner-issues-mark-read-slash"),
    path("owners/issues/<str:issue_id>", OwnerIssueDetailView.as_view(), name="owner-issue-detail"),
    path("owners/issues/<str:issue_id>/", OwnerIssueDetailView.as_view(), name="owner-issue-detail-slash"),
    path("owners/issues/<str:issue_id>/status", OwnerIssueDetailView.as_view(), name="owner-issue-status"),
    path("owners/issues/<str:issue_id>/status/", OwnerIssueDetailView.as_view(), name="owner-issue-status-slash"),

    # Owner Service Desk - Room Change & Vacate Stay Requests
    path("owners/stay-requests", OwnerStayRequestListView.as_view(), name="owner-stay-requests"),
    path("owners/stay-requests/", OwnerStayRequestListView.as_view(), name="owner-stay-requests-slash"),
    path("owners/stay-requests/<str:request_id>/status", OwnerStayRequestDetailView.as_view(), name="owner-stay-request-status"),
    path("owners/stay-requests/<str:request_id>/status/", OwnerStayRequestDetailView.as_view(), name="owner-stay-request-status-slash"),

    # Owner Property Announcements
    path("owners/announcements", OwnerAnnouncementListCreateView.as_view(), name="owner-announcements"),
    path("owners/announcements/", OwnerAnnouncementListCreateView.as_view(), name="owner-announcements-slash"),
    path("owners/announcements/<str:announcement_id>", OwnerAnnouncementDetailView.as_view(), name="owner-announcement-detail"),
    path("owners/announcements/<str:announcement_id>/", OwnerAnnouncementDetailView.as_view(), name="owner-announcement-detail-slash"),

    # Owner Tenant Details (Aadhaar front/back, payment history, vacated date & time)
    path("owners/tenants/details", OwnerTenantDetailsView.as_view(), name="owner-tenant-details"),
    path("owners/tenants/details/", OwnerTenantDetailsView.as_view(), name="owner-tenant-details-slash"),
    path("owners/tenants/vacate", OwnerTenantDetailsView.as_view(), name="owner-tenant-vacate"),
    path("owners/tenants/vacate/", OwnerTenantDetailsView.as_view(), name="owner-tenant-vacate-slash"),
    # Owner OTP-Verified Tenant Registration with Aadhaar KYC & Bed Allotment
    path("owners/tenants/send-otp", OwnerTenantSendOtpView.as_view(), name="owner-tenant-send-otp"),
    path("owners/tenants/send-otp/", OwnerTenantSendOtpView.as_view(), name="owner-tenant-send-otp-slash"),
    path("owners/tenants/verify-otp", OwnerTenantVerifyOtpView.as_view(), name="owner-tenant-verify-otp"),
    path("owners/tenants/verify-otp/", OwnerTenantVerifyOtpView.as_view(), name="owner-tenant-verify-otp-slash"),
    path("owners/tenants/register", OwnerRegisterTenantView.as_view(), name="owner-tenant-register"),
    path("owners/tenants/register/", OwnerRegisterTenantView.as_view(), name="owner-tenant-register-slash"),

    # Owner Expenses
    path("owner-expenses", OwnerExpenseListView.as_view(), name="owner-expenses-me"),
    path("owner-expenses/", OwnerExpenseListView.as_view(), name="owner-expenses-me-slash"),
    path("owner-expenses/<str:phone>", OwnerExpenseListView.as_view(), name="owner-expenses"),
    path("owner-expenses/<str:phone>/", OwnerExpenseListView.as_view(), name="owner-expenses-slash"),
    path("add-expense", OwnerExpenseCreateView.as_view(), name="owner-add-expense"),
    path("add-expense/", OwnerExpenseCreateView.as_view(), name="owner-add-expense-slash"),
    path("update-expense/<str:expense_id>", OwnerExpenseUpdateView.as_view(), name="owner-update-expense"),
    path("update-expense/<str:expense_id>/", OwnerExpenseUpdateView.as_view(), name="owner-update-expense-slash"),

    # Owner Payments & Notifications
    path("owner-payments", OwnerPaymentListView.as_view(), name="owner-payments-me"),
    path("owner-payments/", OwnerPaymentListView.as_view(), name="owner-payments-me-slash"),
    path("owner-payments/<str:phone>", OwnerPaymentListView.as_view(), name="owner-payments"),
    path("owner-payments/<str:phone>/", OwnerPaymentListView.as_view(), name="owner-payments-slash"),
    path("update-payment", OwnerPaymentUpdateView.as_view(), name="owner-update-payment"),
    path("update-payment/", OwnerPaymentUpdateView.as_view(), name="owner-update-payment-slash"),
    path("send-tenant-notification", OwnerSendTenantNotificationView.as_view(), name="owner-send-notification"),
    path("send-tenant-notification/", OwnerSendTenantNotificationView.as_view(), name="owner-send-notification-slash"),

    # Legacy Vacate & Hostel-Change Compatibility Routes
    path("vacate/requests", OwnerLegacyVacateListView.as_view(), name="legacy-vacate-requests"),
    path("vacate/requests/", OwnerLegacyVacateListView.as_view(), name="legacy-vacate-requests-slash"),
    path("vacate/requests/<str:request_id>/action", OwnerLegacyVacateActionView.as_view(), name="legacy-vacate-action"),
    path("vacate/requests/<str:request_id>/action/", OwnerLegacyVacateActionView.as_view(), name="legacy-vacate-action-slash"),
    path("hostel-change/all/<str:owner_phone>", OwnerLegacyHostelChangeListView.as_view(), name="legacy-hostel-change-list"),
    path("hostel-change/all/<str:owner_phone>/", OwnerLegacyHostelChangeListView.as_view(), name="legacy-hostel-change-list-slash"),
    path("hostel-change/approve/<str:request_id>", OwnerLegacyHostelChangeActionView.as_view(action_status="Approved"), name="legacy-hostel-change-approve"),
    path("hostel-change/approve/<str:request_id>/", OwnerLegacyHostelChangeActionView.as_view(action_status="Approved"), name="legacy-hostel-change-approve-slash"),
    path("hostel-change/reject/<str:request_id>", OwnerLegacyHostelChangeActionView.as_view(action_status="Rejected"), name="legacy-hostel-change-reject"),
    path("hostel-change/reject/<str:request_id>/", OwnerLegacyHostelChangeActionView.as_view(action_status="Rejected"), name="legacy-hostel-change-reject-slash"),
]
