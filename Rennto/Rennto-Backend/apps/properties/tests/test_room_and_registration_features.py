"""Tests for AC extra charge, security deposit, room-level details, and room APIs."""
import pytest
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.identity.models import User
from apps.owners.models import Owner
from apps.properties.domain.facilities import has_ac_facility, resolve_ac_extra_charge
from apps.properties.models import BuildingFloor, BuildingRoom, Property
from apps.properties.infrastructure.repositories import PropertyRepository


@pytest.fixture
def owner_setup():
    user = User.objects.create_user(
        mobile="+919876543210",
        password="Password123!",
        role=User.Role.OWNER,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    owner = Owner.objects.create(
        user=user,
        mobile_number="+919876543210",
        full_name="Rajesh Kumar",
        is_verified=True,
    )
    token = RefreshToken.for_user(user)
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return {"user": user, "owner": owner, "client": client}


@pytest.fixture
def property_with_rooms(owner_setup):
    client = owner_setup["client"]
    owner = owner_setup["owner"]

    prop = PropertyRepository.create_property(
        owner=owner,
        property_code="PRP-TEST-001",
        name="Sunshine Luxury Stay",
        property_type=Property.PropertyType.HOSTEL,
        stay_type="Hostel",
        status=Property.Status.ACTIVE,
        basic_rent=8000.00,
        security_deposit=10000.00,
        ac_extra_charge=1500.00,
        facilities=["WiFi", "AC", "Laundry"],
        layout_data=[
            {
                "name": "Floor 1",
                "floorNumber": 1,
                "rooms": [
                    {
                        "number": "101",
                        "sharing": "2 Sharing",
                        "bedCount": 2,
                        "acType": "Non AC",
                        "isAc": False,
                        "price": 8000.00,
                    },
                    {
                        "number": "102",
                        "sharing": "3 Sharing",
                        "bedCount": 3,
                        "acType": "AC",
                        "isAc": True,
                        "price": 9500.00,
                    },
                ],
            }
        ],
    )
    return {"property": prop, "client": client, "owner": owner}


@pytest.mark.django_db
class TestRoomAndRegistrationFeatures:
    """Test suite for new owner registration features, AC charge, and room APIs."""

    def test_ac_facility_detection_and_dynamic_charge(self):
        """Test that AC extra charge is dynamic and tied to AC in facilities."""
        # 1. AC in facilities -> charge saved
        assert has_ac_facility(["WiFi", "AC", "Mess"]) is True
        assert has_ac_facility(["WiFi", "A/C"]) is True
        assert has_ac_facility(["Air Conditioner", "Gym"]) is True
        assert resolve_ac_extra_charge(["WiFi", "AC"], "1500") == 1500.00

        # 2. AC NOT in facilities -> charge is 0.00
        assert has_ac_facility(["WiFi", "Mess", "Laundry"]) is False
        assert resolve_ac_extra_charge(["WiFi", "Mess"], "1500") == 0.00

    def test_property_creation_with_deposit_and_ac_charge(self, owner_setup):
        """Test creating property persists security deposit and AC extra charge."""
        client = owner_setup["client"]
        payload = {
            "propertyName": "Grand Coliving",
            "stayType": "Hostel",
            "basicRent": "9000",
            "securityDeposit": "12000",
            "acExtraCharge": "2000",
            "facilities": ["WiFi", "AC", "Parking"],
            "floors": [
                {
                    "name": "Ground Floor",
                    "floorNumber": 0,
                    "rooms": [
                        {
                            "number": "G01",
                            "sharing": "1 Sharing",
                            "bedCount": 1,
                            # default should be Non-AC
                        }
                    ],
                }
            ],
        }

        res = client.post("/api/v1/properties/", payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        data = res.json()["data"]

        assert float(data["securityDeposit"]) == 12000.00
        assert float(data["acExtraCharge"]) == 2000.00
        assert data["deposit"] == "12000.00"
        assert data["acCharges"] == "2000.00"

        # Verify room default is Non-AC
        room = data["floors"][0]["rooms"][0]
        assert room["number"] == "G01"
        assert room["acType"] == "Non AC"
        assert room["isAc"] is False
        assert room["bedCount"] == 1

        # Check DB row directly
        prop_db = Property.objects.get(id=data["id"])
        assert prop_db.security_deposit == 12000.00
        assert prop_db.ac_extra_charge == 2000.00
        room_db = BuildingRoom.objects.filter(floor__property=prop_db).first()
        assert room_db.ac_type == BuildingRoom.ACType.NON_AC
        assert room_db.is_ac is False

    def test_room_list_api(self, property_with_rooms):
        """Test listing rooms returns room number, bed count, sharing, and AC type."""
        client = property_with_rooms["client"]
        prop = property_with_rooms["property"]

        res = client.get(f"/api/v1/properties/{prop.id}/rooms/")
        assert res.status_code == status.HTTP_200_OK
        rooms = res.json()["data"]
        assert len(rooms) == 2

        room101 = next(r for r in rooms if r["number"] == "101")
        assert room101["bedCount"] == 2
        assert room101["sharingType"] == "2 Sharing"
        assert room101["acType"] == "Non AC"
        assert room101["isAc"] is False

        room102 = next(r for r in rooms if r["number"] == "102")
        assert room102["bedCount"] == 3
        assert room102["acType"] == "AC"
        assert room102["isAc"] is True

    def test_room_create_api(self, property_with_rooms):
        """Test creating a room on a floor."""
        client = property_with_rooms["client"]
        prop = property_with_rooms["property"]

        payload = {
            "number": "103",
            "bedCount": 4,
            "acType": "AC",
            "rent": 11000.00,
        }

        res = client.post(f"/api/v1/properties/{prop.id}/rooms/", payload, format="json")
        assert res.status_code == status.HTTP_201_CREATED
        created = res.json()["data"]
        assert created["number"] == "103"
        assert created["bedCount"] == 4
        assert created["sharing"] == "4 Sharing"
        assert created["acType"] == "AC"
        assert created["isAc"] is True

        # Verify DB and layout_data synchronization
        prop.refresh_from_db()
        assert any(r["number"] == "103" for fl in prop.layout_data for r in fl["rooms"])

    def test_room_edit_api(self, property_with_rooms):
        """Test updating room number, sharing/bed count, and AC type."""
        client = property_with_rooms["client"]
        prop = property_with_rooms["property"]

        room = BuildingRoom.objects.filter(floor__property=prop, number="101").first()
        payload = {
            "number": "101A",
            "bedCount": 3,
            "acType": "AC",
            "rent": 9200.00,
        }

        res = client.patch(f"/api/v1/properties/{prop.id}/rooms/{room.id}/", payload, format="json")
        assert res.status_code == status.HTTP_200_OK
        updated = res.json()["data"]
        assert updated["number"] == "101A"
        assert updated["bedCount"] == 3
        assert updated["sharing"] == "3 Sharing"
        assert updated["acType"] == "AC"
        assert updated["isAc"] is True

        room.refresh_from_db()
        assert room.number == "101A"
        assert room.bed_count == 3
        assert room.ac_type == BuildingRoom.ACType.AC
        assert room.is_ac is True

    def test_room_delete_api(self, property_with_rooms):
        """Test deleting a room."""
        client = property_with_rooms["client"]
        prop = property_with_rooms["property"]

        room = BuildingRoom.objects.filter(floor__property=prop, number="102").first()
        res = client.delete(f"/api/v1/properties/{prop.id}/rooms/{room.id}/")
        assert res.status_code == status.HTTP_200_OK

        assert not BuildingRoom.objects.filter(id=room.id).exists()
        prop.refresh_from_db()
        assert not any(r["number"] == "102" for fl in prop.layout_data for r in fl["rooms"])

    def test_bulk_room_batch_update(self, property_with_rooms):
        """Test batch room update applies beds and AC type across multiple rooms."""
        client = property_with_rooms["client"]
        prop = property_with_rooms["property"]

        room_ids = list(BuildingRoom.objects.filter(floor__property=prop).values_list("id", flat=True))
        payload = {
            "action": "update",
            "roomIds": [str(rid) for rid in room_ids],
            "bedCount": 3,
            "acType": "AC",
        }

        res = client.post(f"/api/v1/properties/{prop.id}/rooms/batch/", payload, format="json")
        assert res.status_code == status.HTTP_200_OK
        assert res.json()["data"]["affectedCount"] == 2

        for rm in BuildingRoom.objects.filter(id__in=room_ids):
            assert rm.bed_count == 3
            assert rm.sharing == "3 Sharing"
            assert rm.ac_type == BuildingRoom.ACType.AC
            assert rm.is_ac is True

    def test_bulk_room_batch_delete(self, property_with_rooms):
        """Test batch deleting selected rooms."""
        client = property_with_rooms["client"]
        prop = property_with_rooms["property"]

        room_ids = list(BuildingRoom.objects.filter(floor__property=prop).values_list("id", flat=True))
        payload = {
            "action": "delete",
            "roomIds": [str(room_ids[0])],
        }

        res = client.post(f"/api/v1/properties/{prop.id}/rooms/batch/", payload, format="json")
        assert res.status_code == status.HTTP_200_OK
        assert res.json()["data"]["affectedCount"] == 1
        assert BuildingRoom.objects.filter(floor__property=prop).count() == 1

    def test_owner_dashboard_returns_security_deposit_and_ac_charge(self, property_with_rooms):
        """Test /api/owner_data endpoint returns security deposit, AC charge, and room AC details."""
        client = property_with_rooms["client"]

        res = client.get("/api/owner_data/")
        assert res.status_code == 200
        data = res.json()

        assert data["securityDeposit"] == 10000.00
        assert data["acExtraCharge"] == 1500.00
        assert data["step2"]["property_details"]["security_deposit"] == 10000.00
        assert data["step2"]["property_details"]["ac_extra_charge"] == 1500.00

        # Check room details in floors
        rooms = data["floors"][0]["rooms"]
        assert len(rooms) == 2
        r1 = next(r for r in rooms if r["number"] == "101")
        assert r1["acType"] == "Non AC"
        assert r1["isAc"] is False
        assert r1["bedCount"] == 2

    def test_room_rent_calculation_for_ac_and_non_ac(self, owner_setup):
        """Test rooms without explicit rent automatically compute basic_rent for Non-AC and basic_rent + ac_extra for AC."""
        owner = owner_setup["owner"]
        prop = PropertyRepository.create_property(
            owner=owner,
            property_code="PRP-RENT-CALC",
            name="Rent Test Stay",
            property_type=Property.PropertyType.HOSTEL,
            stay_type="Hostel",
            status=Property.Status.ACTIVE,
            basic_rent=6000.00,
            security_deposit=5000.00,
            ac_extra_charge=1200.00,
            facilities=["AC", "WiFi"],
            layout_data=[
                {
                    "name": "Floor 1",
                    "floorNumber": 1,
                    "rooms": [
                        {"number": "101", "acType": "Non AC"},
                        {"number": "102", "acType": "AC"},
                    ],
                }
            ],
        )
        r_non_ac = BuildingRoom.objects.get(floor__property=prop, number="101")
        assert float(r_non_ac.rent) == 6000.00
        assert r_non_ac.ac_type == BuildingRoom.ACType.NON_AC

        r_ac = BuildingRoom.objects.get(floor__property=prop, number="102")
        assert float(r_ac.rent) == 7200.00
        assert r_ac.ac_type == BuildingRoom.ACType.AC

