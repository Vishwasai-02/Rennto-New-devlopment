"""Tests for Tenant profile use cases."""
import pytest
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.identity.models import User
from apps.tenants.models import Tenant


@pytest.fixture
def tenant_client():
    user = User.objects.create_user(
        mobile="+919876543277",
        password="Password123!",
        role=User.Role.TENANT,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    tenant = Tenant.objects.create(
        user=user,
        mobile_number="+919876543277",
        full_name="Profile Tenant",
        is_verified=True,
    )
    token = RefreshToken.for_user(user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return client


@pytest.fixture
def owner_client():
    user = User.objects.create_user(
        mobile="+919876543266",
        password="Password123!",
        role=User.Role.OWNER,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    token = RefreshToken.for_user(user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return client


@pytest.mark.django_db
class TestTenantProfile:
    def test_get_tenant_profile(self, tenant_client):
        res = tenant_client.get("/api/v1/tenants/me")
        assert res.status_code == status.HTTP_200_OK
        data = res.json()["data"]
        assert data["mobileNumber"] == "+919876543277"
        assert data["fullName"] == "Profile Tenant"

    def test_update_tenant_profile(self, tenant_client):
        res = tenant_client.patch(
            "/api/v1/tenants/me",
            {
                "fullName": "Updated Tenant Name",
                "emergencyContact": "+919999999999",
                "gender": "male",
                "occupation": "Software Engineer",
                "permanentAddress": "123 Main Street, Bangalore",
                "aadhaarNumber": "987654321012",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_200_OK
        data = res.json()["data"]
        assert data["fullName"] == "Updated Tenant Name"
        assert data["emergencyContact"] == "+919999999999"
        assert data["gender"] == "male"
        assert data["occupation"] == "Software Engineer"
        assert data["permanentAddress"] == "123 Main Street, Bangalore"
        assert data["aadhaarNumber"] == "987654321012"

    def test_owner_cannot_access_tenant_me(self, owner_client):
        res = owner_client.get("/api/v1/tenants/me")
        assert res.status_code == status.HTTP_403_FORBIDDEN

    @pytest.mark.parametrize(
        "invalid_contact",
        ["12345", "98765432101", "98765abcde", "9876543210a"],
    )
    def test_reject_invalid_emergency_contact(self, tenant_client, invalid_contact):
        res = tenant_client.patch(
            "/api/v1/tenants/me",
            {"emergencyContact": invalid_contact},
            format="json",
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_accept_exact_10_digit_emergency_contact(self, tenant_client):
        res = tenant_client.patch(
            "/api/v1/tenants/me",
            {"emergencyContact": "9876543210"},
            format="json",
        )
        assert res.status_code == status.HTTP_200_OK
        assert res.json()["data"]["emergencyContact"] == "9876543210"
