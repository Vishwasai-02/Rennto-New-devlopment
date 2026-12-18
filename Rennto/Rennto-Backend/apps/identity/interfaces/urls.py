"""URL routing for identity and auth APIs supporting both web and mobile frontend routes."""
from django.urls import path
from apps.identity.interfaces.views import (
    CheckUserView,
    LoginView,
    LogoutView,
    RegisterView,
    SendOtpView,
    TokenRefreshView,
    UserMeView,
    UserSessionDetailView,
    UserSessionsView,
    VerifyOtpView,
)

urlpatterns = [
    # Auth endpoints (support both with & without trailing slash, and frontend aliases)
    path("auth/register", RegisterView.as_view(), name="auth-register"),
    path("auth/register/", RegisterView.as_view(), name="auth-register-slash"),
    path("auth/login", LoginView.as_view(), name="auth-login"),
    path("auth/login/", LoginView.as_view(), name="auth-login-slash"),
    path("auth/otp/send", SendOtpView.as_view(), name="auth-otp-send"),
    path("auth/otp/send/", SendOtpView.as_view(), name="auth-otp-send-slash"),
    path("auth/request-otp", SendOtpView.as_view(), name="auth-request-otp"),
    path("auth/request-otp/", SendOtpView.as_view(), name="auth-request-otp-slash"),
    path("auth/otp/verify", VerifyOtpView.as_view(), name="auth-otp-verify"),
    path("auth/otp/verify/", VerifyOtpView.as_view(), name="auth-otp-verify-slash"),
    path("auth/verify-otp", VerifyOtpView.as_view(), name="auth-verify-otp"),
    path("auth/verify-otp/", VerifyOtpView.as_view(), name="auth-verify-otp-slash"),
    path("auth/token/refresh", TokenRefreshView.as_view(), name="auth-token-refresh"),
    path("auth/token/refresh/", TokenRefreshView.as_view(), name="auth-token-refresh-slash"),
    path("auth/logout", LogoutView.as_view(), name="auth-logout"),
    path("auth/logout/", LogoutView.as_view(), name="auth-logout-slash"),
    path("auth/check", CheckUserView.as_view(), name="auth-check"),
    path("auth/check/", CheckUserView.as_view(), name="auth-check-slash"),
    # Users endpoints
    path("users/me", UserMeView.as_view(), name="users-me"),
    path("users/me/", UserMeView.as_view(), name="users-me-slash"),
    path("users/me/sessions", UserSessionsView.as_view(), name="users-sessions-list"),
    path("users/me/sessions/", UserSessionsView.as_view(), name="users-sessions-list-slash"),
    path("users/me/sessions/<uuid:session_id>", UserSessionDetailView.as_view(), name="users-session-detail"),
    path("users/me/sessions/<uuid:session_id>/", UserSessionDetailView.as_view(), name="users-session-detail-slash"),
]

