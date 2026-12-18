"""Regression tests for syncing tenant room/bed allocation when owner updates floors/layout_data."""
from datetime import date
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.identity.models import User
from apps.owners.models import Owner
from apps.properties.infrastructure.repositories import PropertyRepository
from apps.properties.interfaces.serializers import PropertyResponseSerializer
from apps.properties.models import Property
from apps.tenants.models import Tenant, TenantJoiningRequest


def make_client_for_user(user: User, role: str) -> APIClient:
    token = RefreshToken.for_user(user)
    token["role"] = role
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return client


class TenantAllocationSyncTests(TestCase):
    def setUp(self):
        self.owner_user = User.objects.create_user(
            mobile="+919444444401",
            password="Password123!",
            role=User.Role.OWNER,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.owner = Owner.objects.create(
            user=self.owner_user,
            mobile_number="+919444444401",
            full_name="Hostel Owner",
            is_verified=True,
        )
        self.prop = Property.objects.create(
            owner=self.owner,
            name="Green View Hostel",
            property_code="GVH001",
            city="Hyderabad",
            state="Telangana",
            location_name="Madhapur",
            stay_type="Boys",
            stay_category="Hostel",
            layout_data=[
                {
                    "id": "floor-1",
                    "floorNo": 1,
                    "label": "Floor 1",
                    "rooms": [
                        {
                            "id": "room-101",
                            "roomNo": 101,
                            "label": "Room 101",
                            "beds": 2,
                            "tenants": [
                                {
                                    "id": "t-1",
                                    "name": "Rahul",
                                    "phone": "+919555555501",
                                    "bed": 1,
                                    "status": "Active",
                                }
                            ],
                        },
                        {
                            "id": "room-102",
                            "roomNo": 102,
                            "label": "Room 102",
                            "beds": 2,
                            "tenants": [],
                        },
                    ],
                }
            ],
        )

        self.tenant_user = User.objects.create_user(
            mobile="+919555555501",
            password="Password123!",
            role=User.Role.TENANT,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.tenant = Tenant.objects.create(
            user=self.tenant_user,
            mobile_number="+919555555501",
            full_name="Rahul",
            is_verified=True,
            current_property_name="Green View Hostel",
            current_room="101",
            current_bed="1",
        )
        self.joining_req = TenantJoiningRequest.objects.create(
            tenant=self.tenant,
            property=self.prop,
            owner=self.owner,
            category=TenantJoiningRequest.Category.NEW_TENANT,
            status=TenantJoiningRequest.Status.APPROVED,
            floor="Floor 1",
            room_number="101",
            bed_number="1",
            check_in_date=date.today(),
            monthly_rent=7000,
        )

    def test_owner_floor_update_syncs_tenant_stay_and_profile(self):
        owner_client = make_client_for_user(self.owner_user, User.Role.OWNER)
        tenant_client = make_client_for_user(self.tenant_user, User.Role.TENANT)

        updated_floors = [
            {
                "id": "floor-1",
                "floorNo": 1,
                "label": "Floor 1",
                "rooms": [
                    {
                        "id": "room-101",
                        "roomNo": 101,
                        "label": "Room 101",
                        "beds": 2,
                        "tenants": [],
                    },
                    {
                        "id": "room-102",
                        "roomNo": 102,
                        "label": "Room 102",
                        "beds": 2,
                        "tenants": [
                            {
                                "id": "t-1",
                                "name": "Rahul",
                                "phone": "+919555555501",
                                "bed": 2,
                                "status": "Active",
                            }
                        ],
                    },
                ],
            }
        ]

        res = owner_client.put(
            f"/api/owner_profile_update/{self.owner.mobile_number}/",
            {"floors": updated_floors, "layout_data": updated_floors},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        # Tenant Dashboard -> Stay API should show Room 102, Bed 2 (not 101 / 1)
        stay_res = tenant_client.get("/api/v1/tenants/me/stay/")
        self.assertEqual(stay_res.status_code, status.HTTP_200_OK)
        stay_data = stay_res.data["data"]
        self.assertEqual(stay_data["roomNumber"], "102")
        self.assertEqual(stay_data["bedNumber"], "2")

        # Tenant Dashboard -> Profile API should show Room 102, Bed 2
        profile_res = tenant_client.get("/api/v1/tenants/me/")
        self.assertEqual(profile_res.status_code, status.HTTP_200_OK)
        profile_data = profile_res.data["data"]
        self.assertEqual(profile_data["currentRoom"], "102")
        self.assertEqual(profile_data["currentBed"], "2")

        # PropertySerializer should show tenant ONLY in Room 102 (no duplicate in 101)
        self.prop.refresh_from_db()
        serialized_floors = PropertyResponseSerializer(self.prop).data["floors"]
        rooms_by_no = {str(r["roomNo"]): r for r in serialized_floors[0]["rooms"]}
        self.assertEqual(len(rooms_by_no["101"]["tenants"]), 0)
        self.assertEqual(len(rooms_by_no["102"]["tenants"]), 1)
        self.assertEqual(rooms_by_no["102"]["tenants"][0]["bed"], 2)

    def test_property_repository_update_syncs_bed_change_within_same_room(self):
        updated_floors = [
            {
                "id": "floor-1",
                "floorNo": 1,
                "label": "Floor 1",
                "rooms": [
                    {
                        "id": "room-101",
                        "roomNo": 101,
                        "label": "Room 101",
                        "beds": 2,
                        "tenants": [
                            {
                                "id": "t-1",
                                "name": "Rahul",
                                "phone": "+919555555501",
                                "bed": 2,
                                "status": "Active",
                            }
                        ],
                    },
                ],
            }
        ]
        PropertyRepository.update_property(self.prop, {"layout_data": updated_floors})

        self.tenant.refresh_from_db()
        self.joining_req.refresh_from_db()
        self.assertEqual(self.tenant.current_room, "101")
        self.assertEqual(self.tenant.current_bed, "2")
        self.assertEqual(self.joining_req.room_number, "101")
        self.assertEqual(self.joining_req.bed_number, "2")

    def test_multiple_allocations_supersede_previous_approved_requests(self):
        owner_client = make_client_for_user(self.owner_user, User.Role.OWNER)
        tenant_client = make_client_for_user(self.tenant_user, User.Role.TENANT)

        # Second approved joining request (simulating re-allotment / room change)
        second_req = TenantJoiningRequest.objects.create(
            tenant=self.tenant,
            property=self.prop,
            owner=self.owner,
            category=TenantJoiningRequest.Category.EXISTING_TENANT,
            status=TenantJoiningRequest.Status.PENDING,
            floor="Floor 1",
            room_number="102",
            bed_number="2",
            check_in_date=date.today(),
            monthly_rent=7000,
        )

        res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{second_req.id}/status/",
            {"status": "Approved", "floor": "Floor 1", "roomNumber": "102", "bedNumber": "2"},
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)

        # Older approved request must be marked Withdrawn (inactive)
        self.joining_req.refresh_from_db()
        self.assertEqual(self.joining_req.status, TenantJoiningRequest.Status.WITHDRAWN)

        # Tenant joining-requests list should have only ONE Approved entry (Room 102, Bed 2)
        list_res = tenant_client.get("/api/v1/tenants/joining-requests/")
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        approved = [r for r in list_res.data["data"] if r["status"] == "Approved"]
        self.assertEqual(len(approved), 1)
        self.assertEqual(approved[0]["roomNumber"], "102")
        self.assertEqual(approved[0]["bedNumber"], "2")
