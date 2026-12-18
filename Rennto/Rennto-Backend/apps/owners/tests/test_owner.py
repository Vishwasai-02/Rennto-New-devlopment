"""Tests for Owner profile use cases."""
import pytest
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.identity.models import User
from apps.owners.models import Owner


@pytest.fixture
def owner_client():
    user = User.objects.create_user(
        mobile="+919876543299",
        password="Password123!",
        role=User.Role.OWNER,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    owner = Owner.objects.create(
        user=user,
        mobile_number="+919876543299",
        full_name="Profile Owner",
        is_verified=True,
    )
    token = RefreshToken.for_user(user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return client


@pytest.fixture
def tenant_client():
    user = User.objects.create_user(
        mobile="+919876543288",
        password="Password123!",
        role=User.Role.TENANT,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    token = RefreshToken.for_user(user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return client


@pytest.mark.django_db
class TestOwnerProfile:
    def test_get_owner_profile(self, owner_client):
        res = owner_client.get("/api/v1/owners/me")
        assert res.status_code == status.HTTP_200_OK
        data = res.json()["data"]
        assert data["mobileNumber"] == "+919876543299"
        assert data["fullName"] == "Profile Owner"

    def test_update_owner_profile(self, owner_client):
        res = owner_client.patch("/api/v1/owners/me", {"fullName": "Updated Owner Name"}, format="json")
        assert res.status_code == status.HTTP_200_OK
        assert res.json()["data"]["fullName"] == "Updated Owner Name"

    def test_tenant_cannot_access_owner_me(self, tenant_client):
        res = tenant_client.get("/api/v1/owners/me")
        assert res.status_code == status.HTTP_403_FORBIDDEN

    def test_owner_data_without_jwt_returns_401(self):
        client = APIClient()
        res = client.get("/api/owner_data/9876543299/")
        assert res.status_code == status.HTTP_401_UNAUTHORIZED

    def test_tenant_cannot_access_owner_data(self, tenant_client):
        res = tenant_client.get("/api/owner_data/9876543299/")
        assert res.status_code == status.HTTP_403_FORBIDDEN

    def test_owner_cannot_access_another_owner_data(self, owner_client):
        res = owner_client.get("/api/owner_data/9111222333/")
        assert res.status_code == status.HTTP_403_FORBIDDEN

    def test_authenticated_owner_can_access_own_data(self, owner_client):
        res = owner_client.get("/api/owner_data/9876543299/")
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert data["step1"]["name"] == "Profile Owner"
        assert data["step1"]["phone"] == "+919876543299"

    def test_authenticated_owner_can_access_direct_endpoint(self, owner_client):
        res = owner_client.get("/api/owner_data/")
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert data["step1"]["name"] == "Profile Owner"
