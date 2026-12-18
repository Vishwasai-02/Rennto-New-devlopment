"""API Views for Identity, Authentication, and Session management."""
from __future__ import annotations

from drf_spectacular.utils import extend_schema, inline_serializer
from rest_framework import serializers, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.identity.interfaces.serializers import (
    CheckUserRequestSerializer,
    LoginRequestSerializer,
    LogoutRequestSerializer,
    RegisterRequestSerializer,
    SendOtpRequestSerializer,
    TokenRefreshRequestSerializer,
    UpdateUserRequestSerializer,
    UserSessionResponseSerializer,
    VerifyOtpRequestSerializer,
)
from apps.identity.services import (
    check_user_registered_use_case,
    delete_user_account_use_case,
    get_user_profile_use_case,
    get_user_sessions_use_case,
    login_use_case,
    logout_use_case,
    refresh_token_use_case,
    register_user_use_case,
    send_otp_use_case,
    terminate_session_use_case,
    update_user_profile_use_case,
    verify_otp_use_case,
)
from shared.idempotency import handle_idempotency
from shared.response import standard_response


def _get_client_ip(request: Request) -> str | None:
    x_forwarded_for = request.META.get("HTTP_X_FORWARDED_FOR")
    if x_forwarded_for:
        return x_forwarded_for.split(",")[0].strip()
    return request.META.get("REMOTE_ADDR")


class RegisterView(APIView):
    """POST /auth/register - Register new user and route to role aggregate."""
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = RegisterRequestSerializer

    @extend_schema(
        summary="User Registration",
        description="Register a new Owner or Tenant with mobile number and profile details. Routes via strategy dictionary.",
        request=RegisterRequestSerializer,
    )
    def post(self, request: Request) -> Response:
        serializer = RegisterRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        def _execute():
            result = register_user_use_case(serializer.validated_data)
            request_id = getattr(request, "request_id", "req_unknown")
            return standard_response(
                data=result,
                meta={"requestId": request_id},
                status_code=status.HTTP_201_CREATED,
            )

        return handle_idempotency(request, _execute)


class SendOtpView(APIView):
    """POST /auth/otp/send - Generate and dispatch OTP challenge."""
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = SendOtpRequestSerializer

    @extend_schema(
        summary="Send OTP",
        description="Request an OTP for Registration, Login, or Verification with rate limit protection.",
        request=SendOtpRequestSerializer,
    )
    def post(self, request: Request) -> Response:
        serializer = SendOtpRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = send_otp_use_case(
            mobile_raw=serializer.validated_data["mobile"],
            purpose=serializer.validated_data["purpose"],
        )
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})


class VerifyOtpView(APIView):
    """POST /auth/otp/verify - Verify OTP and issue JWT access and refresh tokens."""
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = VerifyOtpRequestSerializer

    @extend_schema(
        summary="Verify OTP",
        description="Verify OTP code, mark mobile/profile verified, and return JWT token pair.",
        request=VerifyOtpRequestSerializer,
    )
    def post(self, request: Request) -> Response:
        serializer = VerifyOtpRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = verify_otp_use_case(
            mobile_raw=serializer.validated_data["mobile"],
            otp_code=serializer.validated_data["otp"],
            purpose=serializer.validated_data["purpose"],
            role=serializer.validated_data.get("role", ""),
            ip_address=_get_client_ip(request),
            user_agent=request.META.get("HTTP_USER_AGENT", ""),
        )
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})


class LoginView(APIView):
    """POST /auth/login - Mobile and OTP authentication."""
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = LoginRequestSerializer

    @extend_schema(
        summary="User Login",
        description="Authenticate user with mobile number and OTP.",
        request=LoginRequestSerializer,
    )
    def post(self, request: Request) -> Response:
        serializer = LoginRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = login_use_case(
            mobile_raw=serializer.validated_data["mobile"],
            password=serializer.validated_data.get("password", ""),
            otp=serializer.validated_data.get("otp", ""),
            role=serializer.validated_data.get("role", ""),
            ip_address=_get_client_ip(request),
            user_agent=request.META.get("HTTP_USER_AGENT", ""),
        )
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})


class CheckUserView(APIView):
    """Check whether a user with given mobile is already registered."""
    authentication_classes = []
    permission_classes = [AllowAny]
    serializer_class = CheckUserRequestSerializer

    @extend_schema(summary="Check User Registration Status", request=CheckUserRequestSerializer)
    def post(self, request: Request) -> Response:
        serializer = CheckUserRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = check_user_registered_use_case(
            mobile_raw=serializer.validated_data["mobile"],
            role=serializer.validated_data.get("role", ""),
        )
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})

    def get(self, request: Request) -> Response:
        mobile = request.query_params.get("mobile") or request.query_params.get("phone", "")
        role = request.query_params.get("role", "")
        result = check_user_registered_use_case(mobile_raw=mobile, role=role)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})


class TokenRefreshView(APIView):
    """POST /auth/token/refresh - Rotate refresh token and issue new token pair."""
    permission_classes = [AllowAny]
    serializer_class = TokenRefreshRequestSerializer

    @extend_schema(
        summary="Refresh JWT Token",
        description="Rotate refresh token and issue new access & refresh tokens.",
        request=TokenRefreshRequestSerializer,
    )
    def post(self, request: Request) -> Response:
        serializer = TokenRefreshRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = refresh_token_use_case(
            refresh_token_str=serializer.validated_data["refresh"]
        )
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})


class LogoutView(APIView):
    """POST /auth/logout - Blacklist refresh token and close user session."""
    permission_classes = [AllowAny]
    serializer_class = LogoutRequestSerializer

    @extend_schema(
        summary="User Logout",
        description="Invalidate session and blacklist refresh token.",
        request=LogoutRequestSerializer,
    )
    def post(self, request: Request) -> Response:
        serializer = LogoutRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = logout_use_case(refresh_token_str=serializer.validated_data["refresh"])
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})


class UserMeView(APIView):
    """GET, PATCH, DELETE /users/me - User profile management."""
    permission_classes = [IsAuthenticated]
    serializer_class = UpdateUserRequestSerializer

    @extend_schema(summary="Get User Profile")
    def get(self, request: Request) -> Response:
        result = get_user_profile_use_case(request.user)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})

    @extend_schema(summary="Update User Profile", request=UpdateUserRequestSerializer)
    def patch(self, request: Request) -> Response:
        serializer = UpdateUserRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        result = update_user_profile_use_case(request.user, serializer.validated_data)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})

    @extend_schema(summary="Deactivate User Account")
    def delete(self, request: Request) -> Response:
        result = delete_user_account_use_case(request.user)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})


class UserSessionsView(APIView):
    """GET /users/me/sessions - List active sessions for user."""
    permission_classes = [IsAuthenticated]
    serializer_class = UserSessionResponseSerializer

    @extend_schema(summary="List User Sessions", responses={200: UserSessionResponseSerializer(many=True)})
    def get(self, request: Request) -> Response:
        result = get_user_sessions_use_case(request.user)
        from shared.pagination import StandardPagination
        return StandardPagination.paginate_and_respond(request, result, view=self)


class UserSessionDetailView(APIView):
    """DELETE /users/me/sessions/{sessionId} - Terminate a specific session."""
    permission_classes = [IsAuthenticated]

    @extend_schema(
        summary="Terminate User Session",
        responses={
            200: inline_serializer(
                name="TerminateSessionResponse",
                fields={
                    "success": serializers.BooleanField(),
                    "data": inline_serializer(
                        name="TerminateSessionData",
                        fields={"message": serializers.CharField()},
                    ),
                },
            )
        },
    )
    def delete(self, request: Request, session_id: str) -> Response:
        result = terminate_session_use_case(request.user, session_id)
        request_id = getattr(request, "request_id", "req_unknown")
        return standard_response(data=result, meta={"requestId": request_id})
