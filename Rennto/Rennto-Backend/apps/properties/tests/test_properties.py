"""Tests for Property aggregate, multi-property ownership, code generation, and invariants."""
import pytest
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.identity.models import User
from apps.owners.models import Owner
from apps.properties.models import Property


@pytest.fixture
def owner_one_setup():
    """Create Owner One and authenticated client."""
    user = User.objects.create_user(
        mobile="+919876500001",
        password="Password123!",
        role=User.Role.OWNER,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    owner = Owner.objects.create(
        user=user,
        mobile_number="+919876500001",
        full_name="Owner One",
        is_verified=True,
    )
    token = RefreshToken.for_user(user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return {"user": user, "owner": owner, "client": client}


@pytest.fixture
def owner_two_setup():
    """Create Owner Two and authenticated client."""
    user = User.objects.create_user(
        mobile="+919876500002",
        password="Password123!",
        role=User.Role.OWNER,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    owner = Owner.objects.create(
        user=user,
        mobile_number="+919876500002",
        full_name="Owner Two",
        is_verified=True,
    )
    token = RefreshToken.for_user(user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return {"user": user, "owner": owner, "client": client}


@pytest.mark.django_db
class TestPropertyAggregate:
    """Test Property use cases, uniqueness, and ownership boundaries."""

    def test_owner_can_create_multiple_properties(self, owner_one_setup):
        """One owner can create multiple properties, each with an auto-generated unique property_code."""
        client = owner_one_setup["client"]

        prop1_data = {
            "name": "Green Villa PG",
            "propertyType": "PG",
            "address": {
                "addressLine1": "100 MG Road",
                "city": "Bengaluru",
                "state": "Karnataka",
                "postalCode": "560001",
            },
        }
        res1 = client.post("/api/v1/properties", prop1_data, format="json")
        assert res1.status_code == status.HTTP_201_CREATED
        p1 = res1.json()["data"]
        assert p1["name"] == "Green Villa PG"
        assert p1["propertyCode"].startswith("PRP-")
        assert p1["status"] == "DRAFT"

        prop2_data = {
            "name": "Skyline Apartments",
            "propertyType": "APARTMENT",
            "address": {
                "addressLine1": "200 Indiranagar",
                "city": "Bengaluru",
                "state": "Karnataka",
                "postalCode": "560038",
            },
        }
        res2 = client.post("/api/v1/properties", prop2_data, format="json")
        assert res2.status_code == status.HTTP_201_CREATED
        p2 = res2.json()["data"]

        # Ensure both properties belong to owner one
        assert Property.objects.filter(owner_id="+919876500001").count() == 2
        # Ensure property codes are distinct
        assert p1["propertyCode"] != p2["propertyCode"]

    def test_property_code_is_unique(self, owner_one_setup):
        """Property code uniqueness is strictly guaranteed."""
        client = owner_one_setup["client"]
        res = client.post(
            "/api/v1/properties",
            {
                "name": "Sunrise Hostel",
                "propertyType": "HOSTEL",
                "address": {
                    "addressLine1": "12 Residency Rd",
                    "city": "Hyderabad",
                    "state": "Telangana",
                    "postalCode": "500001",
                },
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED
        code = res.json()["data"]["propertyCode"]

        # Check DB unique constraint
        matching_count = Property.objects.filter(property_code=code).count()
        assert matching_count == 1

        # Check owner ID has exactly 10 digits
        owner = owner_one_setup["owner"]
        owner.refresh_from_db()
        assert len(owner.owner_id) == 10
        assert owner.owner_id == "9876500001"

        # Check property ID/code relates directly to owner phone number with type letter H
        assert code.startswith("PRP-H-9876500001-")

    def test_owner_cannot_access_or_modify_another_owners_property(
        self, owner_one_setup, owner_two_setup
    ):
        """Resource ownership check: Owner Two CANNOT access or modify Owner One's property."""
        client_one = owner_one_setup["client"]
        client_two = owner_two_setup["client"]

        # Owner One creates a property
        create_res = client_one.post(
            "/api/v1/properties",
            {
                "name": "Owner One Secret Villa",
                "propertyType": "RESIDENTIAL",
                "address": {
                    "addressLine1": "Sector 4",
                    "city": "Pune",
                    "state": "Maharashtra",
                    "postalCode": "411001",
                },
            },
            format="json",
        )
        prop_id = create_res.json()["data"]["id"]

        # Owner Two attempts to GET Owner One's property -> 404 RESOURCE_NOT_FOUND
        get_res = client_two.get(f"/api/v1/properties/{prop_id}")
        assert get_res.status_code == status.HTTP_404_NOT_FOUND
        assert get_res.json()["error"]["code"] == "RESOURCE_NOT_FOUND"

        # Owner Two attempts to PATCH Owner One's property -> 404
        patch_res = client_two.patch(
            f"/api/v1/properties/{prop_id}",
            {"name": "Hacked Name"},
            format="json",
        )
        assert patch_res.status_code == status.HTTP_404_NOT_FOUND

        # Owner Two attempts to DELETE Owner One's property -> 404
        del_res = client_two.delete(f"/api/v1/properties/{prop_id}")
        assert del_res.status_code == status.HTTP_404_NOT_FOUND

    def test_delete_property_allowed_only_in_draft_status(self, owner_one_setup):
        """Delete property is permitted only while status is DRAFT."""
        client = owner_one_setup["client"]
        res = client.post(
            "/api/v1/properties",
            {
                "name": "Draft Property",
                "propertyType": "PG",
                "address": {
                    "addressLine1": "Lane 1",
                    "city": "Chennai",
                    "state": "Tamil Nadu",
                    "postalCode": "600001",
                },
            },
            format="json",
        )
        prop_id = res.json()["data"]["id"]

        # When status is ACTIVE, delete must fail with BUSINESS_RULE_VIOLATION
        prop = Property.objects.get(id=prop_id)
        prop.status = Property.Status.ACTIVE
        prop.save()

        active_del_res = client.delete(f"/api/v1/properties/{prop_id}")
        assert active_del_res.status_code == status.HTTP_422_UNPROCESSABLE_ENTITY
        assert active_del_res.json()["error"]["code"] == "BUSINESS_RULE_VIOLATION"

        # Revert to DRAFT -> deletion succeeds
        prop.status = Property.Status.DRAFT
        prop.save()
        draft_del_res = client.delete(f"/api/v1/properties/{prop_id}")
        assert draft_del_res.status_code == status.HTTP_200_OK

    def test_idempotency_key_prevents_duplicate_property_creation(self, owner_one_setup):
        """Retrying POST /properties with Idempotency-Key returns cached response without duplicate creation."""
        client = owner_one_setup["client"]
        idempotency_key = "idemp-key-test-uuid-12345"

        payload = {
            "name": "Idempotent PG",
            "propertyType": "PG",
            "address": {
                "addressLine1": "Outer Ring Road",
                "city": "Bengaluru",
                "state": "Karnataka",
                "postalCode": "560103",
            },
        }

        # First request
        res1 = client.post(
            "/api/v1/properties",
            payload,
            format="json",
            HTTP_IDEMPOTENCY_KEY=idempotency_key,
        )
        assert res1.status_code == status.HTTP_201_CREATED
        p1_id = res1.json()["data"]["id"]

        # Retry identical request with same Idempotency-Key
        res2 = client.post(
            "/api/v1/properties",
            payload,
            format="json",
            HTTP_IDEMPOTENCY_KEY=idempotency_key,
        )
        assert res2.status_code == status.HTTP_201_CREATED
        assert res2.has_header("X-Idempotent-Replay")
        p2_id = res2.json()["data"]["id"]

        # IDs must match and only one property was created
        assert p1_id == p2_id
        assert Property.objects.filter(name="Idempotent PG").count() == 1

    def test_owner_can_list_their_properties_with_filters(self, owner_one_setup):
        """Owner can list their properties with pagination, city, and status filters."""
        client = owner_one_setup["client"]
        # Create 2 properties
        client.post(
            "/api/v1/properties",
            {
                "name": "Bengaluru PG",
                "propertyType": "PG",
                "address": {"addressLine1": "Blr Rd", "city": "Bengaluru", "state": "KA", "postalCode": "560001"},
            },
            format="json",
        )
        client.post(
            "/api/v1/properties",
            {
                "name": "Delhi Apartment",
                "propertyType": "APARTMENT",
                "address": {"addressLine1": "Connaught Pl", "city": "Delhi", "state": "Delhi", "postalCode": "110001"},
            },
            format="json",
        )

        # Filter by city Bengaluru
        res = client.get("/api/v1/owners/me/properties?city=Bengaluru")
        assert res.status_code == status.HTTP_200_OK
        data = res.json()
        assert data["success"] is True
        assert len(data["data"]) == 1
        assert data["data"][0]["name"] == "Bengaluru PG"
        assert "pagination" in data
        assert data["pagination"]["page"] == 0

    def test_public_endpoints_hide_non_active_properties(self, owner_one_setup):
        """Public listing and detail endpoints only expose ACTIVE properties."""
        draft_prop = Property.objects.create(
            owner=owner_one_setup["owner"],
            name="Hidden Draft PG",
            property_code="PRP-TEST-DRAFT-1",
            status=Property.Status.DRAFT,
        )
        active_prop = Property.objects.create(
            owner=owner_one_setup["owner"],
            name="Public Active PG",
            property_code="PRP-TEST-ACTIVE-1",
            status=Property.Status.ACTIVE,
        )

        anon = APIClient()
        list_res = anon.get("/api/v1/properties/")
        assert list_res.status_code == status.HTTP_200_OK
        returned_ids = {item["id"] for item in list_res.json()["data"]}
        assert str(active_prop.id) in returned_ids
        assert str(draft_prop.id) not in returned_ids

        # Even if ?status=DRAFT is passed by a non-owner, DRAFT remains hidden
        forced_res = anon.get("/api/v1/properties/?status=DRAFT")
        assert forced_res.status_code == status.HTTP_200_OK
        assert str(draft_prop.id) not in {item["id"] for item in forced_res.json()["data"]}

        # Detail endpoint returns 404 for DRAFT and 200 for ACTIVE
        assert anon.get(f"/api/v1/properties/{draft_prop.id}/").status_code == status.HTTP_404_NOT_FOUND
        assert anon.get(f"/api/v1/properties/{active_prop.id}/").status_code == status.HTTP_200_OK

    def test_announcement_rejects_unowned_property_id(self, owner_one_setup, owner_two_setup):
        """Creating an announcement for another owner's propertyId must fail with 403."""
        owner1_prop = Property.objects.create(
            owner=owner_one_setup["owner"],
            name="Owner One Hostel",
            property_code="PRP-TEST-OWN1-1",
            status=Property.Status.ACTIVE,
        )
        Property.objects.create(
            owner=owner_two_setup["owner"],
            name="Owner Two Hostel",
            property_code="PRP-TEST-OWN2-1",
            status=Property.Status.ACTIVE,
        )

        res = owner_two_setup["client"].post(
            "/api/v1/owners/announcements/",
            {"title": "Notice", "message": "Test", "propertyId": str(owner1_prop.id)},
            format="json",
        )
        assert res.status_code == status.HTTP_403_FORBIDDEN
