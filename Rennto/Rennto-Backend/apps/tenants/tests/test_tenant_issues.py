"""Integration tests for Tenant -> Joined Hostel Owner Maintenance Issues flow."""
from datetime import date, timedelta
from django.test import TestCase
from django.utils import timezone
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.identity.models import User
from apps.owners.models import Owner
from apps.properties.models import Property
from apps.tenants.models import Tenant, TenantJoiningRequest


def make_client_for_user(user: User, role: str) -> APIClient:
    token = RefreshToken.for_user(user)
    token["role"] = role
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return client


class TenantIssueFlowTests(TestCase):
    def setUp(self):
        self.owner_user1 = User.objects.create_user(
            mobile="+919333333331",
            password="Password123!",
            role=User.Role.OWNER,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.owner1 = Owner.objects.create(
            user=self.owner_user1,
            mobile_number="+919333333331",
            full_name="Owner One",
            is_verified=True,
        )

        self.owner_user2 = User.objects.create_user(
            mobile="+919333333332",
            password="Password123!",
            role=User.Role.OWNER,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.owner2 = Owner.objects.create(
            user=self.owner_user2,
            mobile_number="+919333333332",
            full_name="Owner Two",
            is_verified=True,
        )

        self.prop1 = Property.objects.create(
            owner=self.owner1,
            name="Sri Sai Hostel",
            property_code="PROP001",
            city="Hyderabad",
            state="Telangana",
            location_name="Madhapur",
            stay_type="Boys",
            stay_category="Hostel",
        )
        self.prop2 = Property.objects.create(
            owner=self.owner2,
            name="Other Hostel",
            property_code="PROP002",
            city="Hyderabad",
            state="Telangana",
            location_name="Gachibowli",
            stay_type="Boys",
            stay_category="Hostel",
        )

        self.tenant_user = User.objects.create_user(
            mobile="+919444444441",
            password="Password123!",
            role=User.Role.TENANT,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.tenant = Tenant.objects.create(
            user=self.tenant_user,
            mobile_number="+919444444441",
            full_name="Kiran Kumar",
        )

    def test_tenant_cannot_raise_issue_without_joined_hostel(self):
        client = make_client_for_user(self.tenant_user, "TENANT")
        res = client.post(
            "/api/v1/tenants/issues/",
            {
                "title": "Water tap leaking",
                "category": "Water",
                "severity": "High",
                "description": "Bathroom tap leaking continuously",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_tenant_issue_routed_only_to_joined_hostel_owner(self):
        TenantJoiningRequest.objects.create(
            tenant=self.tenant,
            property=self.prop1,
            owner=self.owner1,
            check_in_date=date.today(),
            status=TenantJoiningRequest.Status.APPROVED,
            floor="Floor 2",
            room_number="204",
            bed_number="Bed 1",
        )

        tenant_client = make_client_for_user(self.tenant_user, "TENANT")
        owner1_client = make_client_for_user(self.owner_user1, "OWNER")
        owner2_client = make_client_for_user(self.owner_user2, "OWNER")

        create_res = tenant_client.post(
            "/api/v1/tenants/issues/",
            {
                "title": "Bed frame broken & water leakage",
                "category": "Bed",
                "severity": "High",
                "description": "Bed plank is cracked in Room 204",
            },
            format="json",
        )
        self.assertEqual(create_res.status_code, status.HTTP_201_CREATED)
        issue_data = create_res.data["data"]
        self.assertEqual(issue_data["propertyId"], str(self.prop1.id))
        self.assertEqual(issue_data["propertyName"], "Sri Sai Hostel")
        self.assertEqual(issue_data["roomNo"], "204")
        self.assertEqual(issue_data["floorNo"], "Floor 2")
        self.assertEqual(issue_data["status"], "Pending")

        o1_list = owner1_client.get("/api/v1/owners/issues/")
        self.assertEqual(o1_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(o1_list.data["data"]), 1)
        self.assertEqual(o1_list.data["data"][0]["id"], issue_data["id"])

        o2_list = owner2_client.get("/api/v1/owners/issues/")
        self.assertEqual(o2_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(o2_list.data["data"]), 0)

        patch_res = owner1_client.patch(
            f"/api/v1/owners/issues/{issue_data['id']}/status/",
            {"status": "Completed", "ownerNote": "Replaced bed plank"},
            format="json",
        )
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data["data"]["status"], "Completed")
        self.assertEqual(patch_res.data["data"]["ownerNote"], "Replaced bed plank")

        t_list = tenant_client.get("/api/v1/tenants/issues/")
        self.assertEqual(t_list.status_code, status.HTTP_200_OK)
        self.assertEqual(len(t_list.data["data"]), 1)
        self.assertEqual(t_list.data["data"][0]["status"], "Completed")
        self.assertTrue(t_list.data["data"][0]["canReopen"])

        # Reopen within 1 hour succeeds
        reopen_ok = owner1_client.patch(
            f"/api/v1/owners/issues/{issue_data['id']}/status/",
            {"status": "Pending"},
            format="json",
        )
        self.assertEqual(reopen_ok.status_code, status.HTTP_200_OK)
        self.assertEqual(reopen_ok.data["data"]["status"], "Pending")

        # Resolve again, then simulate > 1 hour elapsed
        owner1_client.patch(
            f"/api/v1/owners/issues/{issue_data['id']}/status/",
            {"status": "Completed"},
            format="json",
        )
        from apps.tenants.models import TenantIssue
        TenantIssue.objects.filter(id=issue_data["id"]).update(
            resolved_at=timezone.now() - timedelta(hours=1, minutes=5)
        )
        reopen_expired = owner1_client.patch(
            f"/api/v1/owners/issues/{issue_data['id']}/status/",
            {"status": "Pending"},
            format="json",
        )
        self.assertEqual(reopen_expired.status_code, status.HTTP_400_BAD_REQUEST)

    def test_joined_tenant_cannot_book_second_hostel(self):
        self.tenant.current_property_name = self.prop1.name
        self.tenant.current_room = "204"
        self.tenant.current_bed = "Bed 1"
        self.tenant.save(update_fields=["current_property_name", "current_room", "current_bed"])

        TenantJoiningRequest.objects.create(
            tenant=self.tenant,
            property=self.prop1,
            owner=self.owner1,
            check_in_date=date.today(),
            status=TenantJoiningRequest.Status.APPROVED,
            floor="Floor 2",
            room_number="204",
            bed_number="Bed 1",
        )

        tenant_client = make_client_for_user(self.tenant_user, "TENANT")
        res = tenant_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(self.prop2.id),
                "checkInDate": date.today().strftime("%Y-%m-%d"),
                "roomAcType": "Non-AC",
                "sharing": "2 Sharing",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_409_CONFLICT)

    def test_tenant_stay_request_routed_to_joined_hostel_owner(self):
        tenant_client = make_client_for_user(self.tenant_user, "TENANT")
        owner1_client = make_client_for_user(self.owner_user1, "OWNER")
        owner2_client = make_client_for_user(self.owner_user2, "OWNER")

        # Unjoined tenant is blocked
        blocked = tenant_client.post(
            "/api/v1/tenants/stay-requests/",
            {"type": "Room Change", "target": "2 Sharing (AC)", "reason": "Need AC"},
            format="json",
        )
        self.assertEqual(blocked.status_code, status.HTTP_400_BAD_REQUEST)

        # Join Hostel 1
        TenantJoiningRequest.objects.create(
            tenant=self.tenant,
            property=self.prop1,
            owner=self.owner1,
            check_in_date=date.today(),
            status=TenantJoiningRequest.Status.APPROVED,
            floor="Floor 2",
            room_number="204",
            bed_number="Bed 1",
        )

        # Joined tenant submits Room Change request
        created = tenant_client.post(
            "/api/v1/tenants/stay-requests/",
            {
                "type": "Room Change",
                "requestedFloor": "Floor 2",
                "requestedRoom": "205",
                "requestedBed": "Bed 1",
                "preferredSharing": "2 Sharing",
                "roomAcType": "AC",
                "reason": "Need AC room",
                "effectiveDate": "05 Dec 2026",
            },
            format="json",
        )
        self.assertEqual(created.status_code, status.HTTP_201_CREATED)
        req_id = created.data["data"]["id"]
        self.assertEqual(created.data["data"]["propertyId"], str(self.prop1.id))

        # Owner 1 sees it, Owner 2 does not
        o1 = owner1_client.get("/api/v1/owners/stay-requests/")
        self.assertEqual(len(o1.data["data"]), 1)
        o2 = owner2_client.get("/api/v1/owners/stay-requests/")
        self.assertEqual(len(o2.data["data"]), 0)

        # Owner 1 approves
        approved = owner1_client.patch(
            f"/api/v1/owners/stay-requests/{req_id}/status/",
            {"status": "Approved", "adminNote": "Moving to 205"},
            format="json",
        )
        self.assertEqual(approved.status_code, status.HTTP_200_OK)
        self.assertEqual(approved.data["data"]["status"], "Approved")

        # Tenant sees Approved
        t_list = tenant_client.get("/api/v1/tenants/stay-requests/")
        self.assertEqual(t_list.data["data"][0]["status"], "Approved")

    def test_approved_vacate_notice_does_not_crash_stay_or_joining_endpoints(self):
        """Regression test: approved Vacate Notice must not raise NameError on stay_fields_cleared."""
        tenant_client = make_client_for_user(self.tenant_user, "TENANT")
        owner1_client = make_client_for_user(self.owner_user1, "OWNER")

        TenantJoiningRequest.objects.create(
            tenant=self.tenant,
            property=self.prop1,
            owner=self.owner1,
            check_in_date=date.today(),
            status=TenantJoiningRequest.Status.APPROVED,
            floor="Floor 2",
            room_number="204",
            bed_number="Bed 1",
        )

        vac_res = tenant_client.post(
            "/api/v1/tenants/stay-requests/",
            {
                "requestType": "Vacate Notice",
                "effectiveDate": "2099-12-31",
                "reason": "Moving out later",
            },
            format="json",
        )
        self.assertEqual(vac_res.status_code, status.HTTP_201_CREATED)
        vac_id = vac_res.data["data"]["id"]

        app_res = owner1_client.patch(
            f"/api/v1/owners/stay-requests/{vac_id}/status/",
            {"status": "Approved"},
            format="json",
        )
        self.assertEqual(app_res.status_code, status.HTTP_200_OK)

        stay_res = tenant_client.get("/api/v1/tenants/me/stay/")
        self.assertEqual(stay_res.status_code, status.HTTP_200_OK)

        joining_res = tenant_client.get("/api/v1/tenants/joining-requests/")
        self.assertEqual(joining_res.status_code, status.HTTP_200_OK)
