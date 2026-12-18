from django.utils import timezone
from django.contrib.auth.hashers import make_password
"""Comprehensive test suite for Authentication and Identity use cases."""
import pytest
from django.urls import reverse
from rest_framework import status
from rest_framework.test import APIClient

from apps.identity.models import OtpRequest, User
from apps.owners.models import Owner
from apps.tenants.models import Tenant


@pytest.fixture
def api_client():
    return APIClient()


@pytest.mark.django_db
class TestAuthenticationFlow:
    """Test full registration, OTP verification, and JWT authentication flows."""

    def test_owner_registration_and_otp_dispatch(self, api_client):
        """Owner registration routes to Owner aggregate and dispatches demo OTP."""
        payload = {
            "mobile": "9876543210",
            "email": "owner@example.com",
            "password": "SecurePassword123!",
            "role": "OWNER",
            "fullName": "Rajesh Kumar",
        }
        response = api_client.post("/api/v1/auth/register", payload, format="json")
        assert response.status_code == status.HTTP_201_CREATED
        data = response.json()
        assert data["success"] is True
        assert data["data"]["verificationRequired"] is True
        assert data["data"]["verificationMethod"] == "OTP"
        assert "userId" in data["data"]
        assert "requestId" in data["meta"]

        # Check DB models created
        user = User.objects.get(mobile="+919876543210")
        assert user.role == User.Role.OWNER
        assert user.id.startswith("USROWN") and len(user.id) == 15
        assert user.is_mobile_verified is False

        owner = Owner.objects.get(mobile_number="+919876543210")
        assert owner.user == user
        assert owner.full_name == "Rajesh Kumar"

        # Check OTP was generated
        otp = OtpRequest.objects.filter(mobile="+919876543210", is_used=False).first()
        assert otp is not None
        assert otp.purpose == OtpRequest.Purpose.REGISTRATION

    def test_tenant_registration_and_role_mapping(self, api_client):
        """Tenant registration routes via dictionary mapping to Tenant aggregate."""
        payload = {
            "mobile": "9123456780",
            "email": "tenant@example.com",
            "password": "TenantPass123!",
            "role": "TENANT",
            "fullName": "Amit Verma",
        }
        response = api_client.post("/api/v1/auth/register", payload, format="json")
        assert response.status_code == status.HTTP_201_CREATED

        user = User.objects.get(mobile="+919123456780")
        assert user.role == User.Role.TENANT
        assert user.id.startswith("USRTNT") and len(user.id) == 15

        tenant = Tenant.objects.get(mobile_number="+919123456780")
        assert tenant.user == user
        assert tenant.full_name == "Amit Verma"

    def test_duplicate_registration_returns_conflict_error(self, api_client):
        """Registering an already existing mobile returns 409 RESOURCE_CONFLICT."""
        payload = {
            "mobile": "9876543210",
            "password": "Password123!",
            "role": "OWNER",
        }
        api_client.post("/api/v1/auth/register", payload, format="json")
        response = api_client.post("/api/v1/auth/register", payload, format="json")
        assert response.status_code == status.HTTP_409_CONFLICT
        data = response.json()
        assert data["success"] is False
        assert data["error"]["code"] == "RESOURCE_CONFLICT"

    def test_otp_verify_and_jwt_generation(self, api_client):
        """Verifying OTP returns JWT access and refresh tokens and creates session."""
        reg_payload = {
            "mobile": "9876543211",
            "password": "OwnerPassword123!",
            "role": "OWNER",
        }
        reg_res = api_client.post("/api/v1/auth/register", reg_payload, format="json")

        real_otp = reg_res.json()["data"]["demoOtp"]
        verify_payload = {
            "mobile": "9876543211",
            "otp": real_otp,
            "purpose": "REGISTRATION",
        }
        response = api_client.post("/api/v1/auth/otp/verify", verify_payload, format="json")
        assert response.status_code == status.HTTP_200_OK
        data = response.json()
        assert data["success"] is True
        assert "accessToken" in data["data"]
        assert "refreshToken" in data["data"]
        assert data["data"]["user"]["isMobileVerified"] is True

        user = User.objects.get(mobile="+919876543211")
        assert user.is_mobile_verified is True
        owner = Owner.objects.get(mobile_number="+919876543211")
        assert owner.is_verified is True

    def test_login_success_and_invalid_credentials(self, api_client):
        """Login with mobile and password."""
        # Create user
        User.objects.create_user(
            mobile="+919876543212",
            password="CorrectPassword123!",
            role=User.Role.OWNER,
            status=User.Status.ACTIVE,
        )

        # Invalid password
        bad_response = api_client.post(
            "/api/v1/auth/login",
            {"mobile": "9876543212", "password": "WrongPassword!"},
            format="json",
        )
        assert bad_response.status_code == status.HTTP_401_UNAUTHORIZED
        assert bad_response.json()["error"]["code"] == "AUTHENTICATION_ERROR"

        # Valid password
        good_response = api_client.post(
            "/api/v1/auth/login",
            {"mobile": "9876543212", "password": "CorrectPassword123!"},
            format="json",
        )
        assert good_response.status_code == status.HTTP_200_OK
        data = good_response.json()
        assert data["success"] is True
        assert "accessToken" in data["data"]
        assert "refreshToken" in data["data"]

    def test_token_refresh_rotation(self, api_client):
        """Token refresh rotates refresh token and blacklists old token."""
        user = User.objects.create_user(
            mobile="+919876543213",
            password="Password123!",
            role=User.Role.OWNER,
            status=User.Status.ACTIVE,
        )
        login_res = api_client.post(
            "/api/v1/auth/login",
            {"mobile": "9876543213", "password": "Password123!"},
            format="json",
        )
        refresh_token = login_res.json()["data"]["refreshToken"]

        # Refresh token
        refresh_res = api_client.post(
            "/api/v1/auth/token/refresh",
            {"refresh": refresh_token},
            format="json",
        )
        assert refresh_res.status_code == status.HTTP_200_OK
        new_refresh = refresh_res.json()["data"]["refreshToken"]
        assert new_refresh != refresh_token

        # Attempting to reuse old refresh token must fail
        reuse_res = api_client.post(
            "/api/v1/auth/token/refresh",
            {"refresh": refresh_token},
            format="json",
        )
        assert reuse_res.status_code == status.HTTP_401_UNAUTHORIZED

    def test_token_refresh_preserves_role_claim(self, api_client):
        """Token refresh preserves the active role claim even for dual-role accounts."""
        from rest_framework_simplejwt.tokens import AccessToken

        user = User.objects.create_user(
            mobile="+919876543219",
            password="Password123!",
            role=User.Role.TENANT,
            status=User.Status.ACTIVE,
        )
        Owner.objects.create(
            user=user,
            mobile_number="+919876543219",
            owner_id="9876543219",
            full_name="Dual Role Owner",
        )
        login_res = api_client.post(
            "/api/v1/auth/login",
            {"mobile": "9876543219", "password": "Password123!", "role": "OWNER"},
            format="json",
        )
        assert login_res.status_code == status.HTTP_200_OK
        refresh_token = login_res.json()["data"]["refreshToken"]

        refresh_res = api_client.post(
            "/api/v1/auth/token/refresh",
            {"refresh": refresh_token},
            format="json",
        )
        assert refresh_res.status_code == status.HTTP_200_OK
        new_access = AccessToken(refresh_res.json()["data"]["accessToken"])
        assert new_access["role"] == "OWNER"

    def test_user_sessions_management(self, api_client):
        """List and delete user sessions."""
        user = User.objects.create_user(
            mobile="+919876543214",
            password="Password123!",
            role=User.Role.OWNER,
            status=User.Status.ACTIVE,
        )
        login_res = api_client.post(
            "/api/v1/auth/login",
            {"mobile": "9876543214", "password": "Password123!"},
            format="json",
        )
        access_token = login_res.json()["data"]["accessToken"]
        session_id = login_res.json()["data"]["sessionId"]

        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {access_token}")
        sessions_res = api_client.get("/api/v1/users/me/sessions")
        assert sessions_res.status_code == status.HTTP_200_OK
        assert len(sessions_res.json()["data"]) >= 1

        del_res = api_client.delete(f"/api/v1/users/me/sessions/{session_id}")
        assert del_res.status_code == status.HTTP_200_OK

    def test_frontend_owner_registration_screen_fields(self, api_client):
        """Matches OwnerRegistrationScreen.tsx: fullName, mobile, email, password."""
        payload = {
            "fullName": "Suresh Raina",
            "mobile": "9811223344",
            "email": "suresh@example.com",
            "password": "SecretPassword99!",
            "role": "OWNER",
        }
        OtpRequest.objects.create(
            mobile="+919844556677",
            otp_hash=make_password("1234"),
            purpose=OtpRequest.Purpose.LOGIN,
            expires_at=timezone.now() + timezone.timedelta(minutes=5),
        )
        res = api_client.post("/api/v1/auth/register/", payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        assert res.json()["success"] is True

        user = User.objects.get(mobile="+919811223344")
        assert user.role == User.Role.OWNER
        owner = Owner.objects.get(mobile_number="+919811223344")
        assert owner.full_name == "Suresh Raina"

    def test_frontend_tenant_registration_with_phone_and_trailing_slash(self, api_client):
        """Matches TenantRegisterScreen.tsx and authApi.ts trailing-slash /auth/register/."""
        payload = {
            "fullName": "Rohit Sharma",
            "phone": "9822334455",
            "role": "tenant",
        }
        OtpRequest.objects.create(
            mobile="+919844556677",
            otp_hash=make_password("1234"),
            purpose=OtpRequest.Purpose.LOGIN,
            expires_at=timezone.now() + timezone.timedelta(minutes=5),
        )
        res = api_client.post("/api/v1/auth/register/", payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        assert res.json()["success"] is True

        user = User.objects.get(mobile="+919822334455")
        assert user.role == User.Role.TENANT
        tenant = Tenant.objects.get(mobile_number="+919822334455")
        assert tenant.full_name == "Rohit Sharma"

    def test_frontend_check_user_registration(self, api_client):
        """Matches mockAuthService.isUserRegistered('owner', phone)."""
        User.objects.create_user(
            mobile="+919833445566",
            role=User.Role.OWNER,
            status=User.Status.ACTIVE,
        )
        # Check existing
        res1 = api_client.post(
            "/api/v1/auth/check",
            {"phone": "9833445566", "role": "owner"},
            format="json",
        )
        assert res1.status_code == status.HTTP_200_OK
        assert res1.json()["data"]["isRegistered"] is True

        # Check non-existing
        res2 = api_client.post(
            "/api/v1/auth/check",
            {"phone": "9999900000", "role": "owner"},
            format="json",
        )
        assert res2.status_code == status.HTTP_200_OK
        assert res2.json()["data"]["isRegistered"] is False

    def test_frontend_login_with_phone_and_otp(self, api_client):
        """Matches mobile phone login with demo OTP 1234."""
        User.objects.create_user(
            mobile="+919844556677",
            role=User.Role.TENANT,
            status=User.Status.ACTIVE,
        )
        OtpRequest.objects.create(
            mobile="+919844556677",
            otp_hash=make_password("1234"),
            purpose=OtpRequest.Purpose.LOGIN,
            expires_at=timezone.now() + timezone.timedelta(minutes=5),
        )
        res = api_client.post(
            "/api/v1/auth/login/",
            {"phone": "9844556677", "otp": "1234"},
            format="json",
        )
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert data["success"] is True
        assert "accessToken" in data["data"]
        assert data["data"]["user"]["mobile"] == "+919844556677"

    def test_full_multi_step_owner_registration_stores_all_fields_in_db(self, api_client):
        """
        Validates every single field and step from RegisterScreen.tsx:
        Step 1: ownerName, selectedIdType, idNumber, selectedStayType, propertyName,
                location, stayCategory, selectedFacilities, basicRent, coverImage, galleryImages
        Step 2: totalFloorsInput, floors (with rooms, sharing, rent)
        Database Verification:
        - Owner profile record created with full_name, id_type, id_number, profile_image
        - Property record created with name, stay_type, stay_category, basic_rent, facilities, layout
        - BuildingFloor & BuildingRoom relational child records created
        - Legacy endpoint /api/owner_data/<phone>/ serves the registered stay and profile
        """
        from apps.properties.models import BuildingFloor, BuildingRoom, Property

        payload = {
            "ownerName": "Venkatesh Rao",
            "selectedIdType": "Aadhaar Card",
            "idNumber": "5566 7788 9900",
            "selectedStayType": "Hostel",
            "propertyName": "Sri Sai Luxury PG",
            "location": "Madhapur, Hyderabad",
            "stayCategory": "Boys",
            "selectedFacilities": ["WiFi", "Mess", "AC", "Laundry"],
            "basicRent": "6500",
            "coverImage": "https://example.com/cover.jpg",
            "galleryImages": ["https://example.com/img1.jpg", "https://example.com/img2.jpg"],
            "totalFloorsInput": "2",
            "floors": [
                {
                    "id": "f1",
                    "name": "Ground Floor",
                    "rooms": [
                        {"id": "r1", "number": "101", "sharing": "2 Sharing", "rent": 6500},
                        {"id": "r2", "number": "102", "sharing": "3 Sharing", "rent": 5500},
                    ],
                },
                {
                    "id": "f2",
                    "name": "First Floor",
                    "rooms": [
                        {"id": "r3", "number": "201", "sharing": "1 Sharing", "rent": 8500},
                    ],
                },
            ],
            "phone": "9899001122",
        }

        # 1. Register Owner
        OtpRequest.objects.create(
            mobile="+919844556677",
            otp_hash=make_password("1234"),
            purpose=OtpRequest.Purpose.LOGIN,
            expires_at=timezone.now() + timezone.timedelta(minutes=5),
        )
        res = api_client.post("/api/v1/auth/register", payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        assert res.json()["success"] is True

        # 2. Verify Database records
        owner = Owner.objects.get(mobile_number="+919899001122")
        assert owner.full_name == "Venkatesh Rao"
        assert owner.id_type == "Aadhaar Card"
        assert owner.id_number == "5566 7788 9900"
        assert owner.profile_image == "https://example.com/cover.jpg"

        prop = Property.objects.get(owner=owner)
        assert prop.name == "Sri Sai Luxury PG"
        assert prop.stay_type == "Hostel"
        assert prop.stay_category == "Boys"
        assert prop.location_name == "Madhapur, Hyderabad"
        assert float(prop.basic_rent) == 6500.0
        assert prop.facilities == ["WiFi", "Mess", "AC", "Laundry"]
        assert prop.cover_image == "https://example.com/cover.jpg"
        assert len(prop.gallery_images) == 2
        assert prop.total_floors == 2

        # 3. Verify Relational Floors and Rooms
        floors_in_db = BuildingFloor.objects.filter(property=prop)
        assert floors_in_db.count() == 2
        rooms_in_db = BuildingRoom.objects.filter(floor__property=prop)
        assert rooms_in_db.count() == 3

        # 4. Verify OTP to obtain JWT, then verify Mobile Owner Screen Endpoint /api/owner_data/<phone>/
        assert "accessToken" not in res.json()["data"]
        verify_res = api_client.post(
            "/api/v1/auth/otp/verify",
            {"mobile": "9899001122", "otp": res.json()["data"]["demoOtp"], "purpose": "REGISTRATION"},
            format="json",
        )
        assert verify_res.status_code == status.HTTP_200_OK
        prop.refresh_from_db()
        assert prop.status == Property.Status.ACTIVE
        public_list = api_client.get("/api/v1/properties/")
        assert any(p["id"] == str(prop.id) for p in public_list.json()["data"])
        token = verify_res.json()["data"]["accessToken"]
        api_client.credentials(HTTP_AUTHORIZATION=f"Bearer {token}")
        owner_data_res = api_client.get("/api/owner_data/9899001122/")
        assert owner_data_res.status_code == 200
        data = owner_data_res.json()
        assert data["step1"]["name"] == "Venkatesh Rao"
        assert data["step1"]["property_name"] == "Sri Sai Luxury PG"
        assert data["step1"]["id_type"] == "Aadhaar Card"
        assert data["step2"]["property_details"]["location"] == "Madhapur, Hyderabad"
        assert len(data["step2"]["property_details"]["floors"]) == 2

        # 5. Verify Owner Login with OTP
        OtpRequest.objects.create(
            mobile="+919899001122",
            otp_hash=make_password("1234"),
            purpose=OtpRequest.Purpose.LOGIN,
            expires_at=timezone.now() + timezone.timedelta(minutes=5),
        )
        login_res = api_client.post(
            "/api/v1/auth/login",
            {"phone": "9899001122", "otp": "1234"},
            format="json",
        )
        assert login_res.status_code == status.HTTP_200_OK
        assert login_res.json()["data"]["user"]["role"] == "OWNER"

    def test_full_tenant_registration_stores_all_fields_in_db(self, api_client):
        """
        Validates every field from TenantRegisterScreen.tsx and TenantAuthScreen.tsx:
        fullName, phone, emergencyContact, OTP login.
        """
        payload = {
            "fullName": "Priya Sharma",
            "phone": "9899334455",
            "emergencyContact": "9899112233",
            "role": "tenant",
        }
        OtpRequest.objects.create(
            mobile="+919844556677",
            otp_hash=make_password("1234"),
            purpose=OtpRequest.Purpose.LOGIN,
            expires_at=timezone.now() + timezone.timedelta(minutes=5),
        )
        res = api_client.post("/api/v1/auth/register", payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED

        # Database verification
        tenant = Tenant.objects.get(mobile_number="+919899334455")
        assert tenant.full_name == "Priya Sharma"
        assert tenant.emergency_contact == "9899112233"

        # Tenant Login with Demo OTP
        OtpRequest.objects.create(
            mobile="+919899334455",
            otp_hash=make_password("1234"),
            purpose=OtpRequest.Purpose.LOGIN,
            expires_at=timezone.now() + timezone.timedelta(minutes=5),
        )
        login_res = api_client.post(
            "/api/v1/auth/login",
            {"phone": "9899334455", "otp": "1234"},
            format="json",
        )
        assert login_res.status_code == status.HTTP_200_OK
        assert login_res.json()["data"]["user"]["role"] == "TENANT"

    def test_tenant_and_owner_multi_role_separation(self, api_client):
        """Allows same mobile for both roles while keeping registrations independent."""
        # 1. Register as Tenant
        t_res = api_client.post("/api/v1/auth/register", {"fullName": "Tenant User", "phone": "9711223344", "role": "tenant"}, format="json")
        assert t_res.status_code == status.HTTP_201_CREATED

        # 2. Check Owner status: must NOT be registered
        check_o = api_client.post("/api/v1/auth/check", {"phone": "9711223344", "role": "OWNER"}, format="json")
        assert check_o.json()["data"]["isRegistered"] is False
        assert check_o.json()["data"]["isOwnerRegistered"] is False
        assert check_o.json()["data"]["isTenantRegistered"] is True

        # 3. Check Tenant status: must be registered
        check_t = api_client.post("/api/v1/auth/check", {"phone": "9711223344", "role": "TENANT"}, format="json")
        assert check_t.json()["data"]["isRegistered"] is True
        assert check_t.json()["data"]["isTenantRegistered"] is True

        # 4. Register Owner with the same mobile
        o_res = api_client.post("/api/v1/auth/register", {"fullName": "Owner User", "phone": "9711223344", "role": "owner"}, format="json")
        assert o_res.status_code == status.HTTP_201_CREATED

        # 5. Now both roles are registered
        check_both_o = api_client.post("/api/v1/auth/check", {"phone": "9711223344", "role": "OWNER"}, format="json")
        assert check_both_o.json()["data"]["isRegistered"] is True
        assert check_both_o.json()["data"]["isOwnerRegistered"] is True
        assert check_both_o.json()["data"]["isTenantRegistered"] is True

    def test_register_rejects_client_is_mobile_verified_takeover(self, api_client):
        """Client-sent isMobileVerified=true must not hijack an existing account or issue tokens."""
        first_res = api_client.post(
            "/api/v1/auth/register",
            {"mobile": "9811002200", "role": "OWNER", "fullName": "Original Owner"},
            format="json",
        )
        assert first_res.status_code == status.HTTP_201_CREATED
        assert "accessToken" not in first_res.json()["data"]

        takeover_res = api_client.post(
            "/api/v1/auth/register",
            {
                "mobile": "9811002200",
                "role": "OWNER",
                "fullName": "Attacker",
                "isMobileVerified": True,
                "is_mobile_verified": True,
            },
            format="json",
        )
        assert takeover_res.status_code == status.HTTP_409_CONFLICT
        assert takeover_res.json()["error"]["code"] == "RESOURCE_CONFLICT"

    def test_pre_registration_verified_otp_preserves_mobile_flow(self, api_client):
        """Genuinely verified pre-registration OTP still allows registration to return JWTs."""
        send_res = api_client.post(
            "/api/v1/auth/otp/send",
            {"mobile": "9811002211", "purpose": "REGISTRATION"},
            format="json",
        )
        assert send_res.status_code == status.HTTP_200_OK
        otp_code = send_res.json()["data"]["demoOtp"]

        verify_res = api_client.post(
            "/api/v1/auth/otp/verify",
            {"mobile": "9811002211", "otp": otp_code, "purpose": "REGISTRATION"},
            format="json",
        )
        assert verify_res.status_code == status.HTTP_200_OK

        reg_res = api_client.post(
            "/api/v1/auth/register",
            {"mobile": "9811002211", "role": "TENANT", "fullName": "Verified Tenant"},
            format="json",
        )
        assert reg_res.status_code == status.HTTP_201_CREATED
        assert reg_res.json()["data"]["verificationRequired"] is False
        assert "accessToken" in reg_res.json()["data"]
        assert "refreshToken" in reg_res.json()["data"]

    def test_login_otp_enforces_max_attempts_lockout(self, api_client):
        """Failed OTP attempts on /auth/login must increment attempts and lock out the OTP."""
        user = User.objects.create_user(
            mobile="+919811002222",
            password="Password123!",
            role=User.Role.TENANT,
            status=User.Status.ACTIVE,
        )
        Tenant.objects.create(user=user, mobile_number="+919811002222", full_name="Lockout Tenant")
        OtpRequest.objects.create(
            mobile="+919811002222",
            otp_hash=make_password("654321"),
            purpose=OtpRequest.Purpose.LOGIN,
            expires_at=timezone.now() + timezone.timedelta(minutes=5),
            max_attempts=3,
        )

        for _ in range(3):
            bad_res = api_client.post(
                "/api/v1/auth/login",
                {"mobile": "9811002222", "otp": "000000"},
                format="json",
            )
            assert bad_res.status_code == status.HTTP_401_UNAUTHORIZED

        # Even the real OTP must now fail because max_attempts was reached
        locked_res = api_client.post(
            "/api/v1/auth/login",
            {"mobile": "9811002222", "otp": "654321"},
            format="json",
        )
        assert locked_res.status_code == status.HTTP_401_UNAUTHORIZED

    def test_otp_purpose_confusion_rejected(self, api_client):
        """An OTP issued for REGISTRATION must not be accepted for LOGIN verification."""
        OtpRequest.objects.create(
            mobile="+919811002233",
            otp_hash=make_password("112233"),
            purpose=OtpRequest.Purpose.REGISTRATION,
            expires_at=timezone.now() + timezone.timedelta(minutes=5),
        )
        res = api_client.post(
            "/api/v1/auth/otp/verify",
            {"mobile": "9811002233", "otp": "112233", "purpose": "LOGIN"},
            format="json",
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_same_mobile_creates_separate_owner_and_tenant_users(self, api_client):
        """Registering the same mobile as TENANT and OWNER creates two separate User rows."""
        mobile = "6281808454"
        res_tenant = api_client.post(
            "/api/v1/auth/register",
            {"mobile": mobile, "role": "TENANT", "fullName": "Dual Tenant"},
            format="json",
        )
        assert res_tenant.status_code == status.HTTP_201_CREATED

        res_owner = api_client.post(
            "/api/v1/auth/register",
            {"mobile": mobile, "role": "OWNER", "fullName": "Dual Owner"},
            format="json",
        )
        assert res_owner.status_code == status.HTTP_201_CREATED

        tenant_user = User.objects.get(mobile="+916281808454", role=User.Role.TENANT)
        owner_user = User.objects.get(mobile="+916281808454", role=User.Role.OWNER)
        assert tenant_user.id != owner_user.id
        assert tenant_user.id.startswith("USRTNT")
        assert owner_user.id.startswith("USROWN")

        tenant = Tenant.objects.get(mobile_number="+916281808454")
        owner = Owner.objects.get(mobile_number="+916281808454")
        assert tenant.user_id == tenant_user.id
        assert owner.user_id == owner_user.id


