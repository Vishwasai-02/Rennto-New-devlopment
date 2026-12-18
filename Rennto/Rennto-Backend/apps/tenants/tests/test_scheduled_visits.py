"""Tests for Scheduled Visits lifecycle across Tenant and Owner APIs."""
from datetime import date, timedelta
import pytest
from rest_framework import status
from rest_framework.test import APIClient

from apps.identity.models import User
from apps.owners.models import Owner
from apps.properties.models import Property
from apps.tenants.models import Tenant, TenantScheduledVisit


def make_client_for_user(user: User, role: str) -> APIClient:
    client = APIClient()
    client.force_authenticate(user=user)
    return client


@pytest.fixture
def visit_test_setup(db):
    # 1. Owner
    owner_user = User.objects.create_user(
        mobile="+919555555551",
        password="Password123!",
        role=User.Role.OWNER,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    owner = Owner.objects.create(
        user=owner_user,
        mobile_number="+919555555551",
        full_name="Vikram Reddy (Owner)",
        is_verified=True,
    )

    # 2. Property
    prop = Property.objects.create(
        owner=owner,
        property_code="PROP-HYD-VISIT-01",
        name="Royal Orchid Men's PG & Hostel",
        stay_type="Hostel",
        property_type=Property.PropertyType.HOSTEL,
        stay_category="Boys",
        location_name="Madhapur, Hyderabad",
        cover_image="https://example.com/prop.jpg",
        basic_rent=6500.00,
        security_deposit=5000.00,
        status=Property.Status.ACTIVE,
    )

    # 3. Tenant User
    tenant_user = User.objects.create_user(
        mobile="+919555555552",
        password="Password123!",
        role=User.Role.TENANT,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    tenant = Tenant.objects.create(
        user=tenant_user,
        mobile_number="+919555555552",
        full_name="Kiran Kumar",
    )

    return {
        "owner_user": owner_user,
        "owner": owner,
        "prop": prop,
        "tenant_user": tenant_user,
        "tenant": tenant,
    }


@pytest.mark.django_db
class TestScheduledVisitsFlow:
    def test_tenant_schedules_visit_and_owner_manages_it(self, visit_test_setup):
        """End-to-end verification of visit scheduling, retrieval, and status updates."""
        tenant_client = make_client_for_user(visit_test_setup["tenant_user"], User.Role.TENANT)
        owner_client = make_client_for_user(visit_test_setup["owner_user"], User.Role.OWNER)
        prop = visit_test_setup["prop"]

        tomorrow_date = (date.today() + timedelta(days=1)).strftime("%Y-%m-%d")

        # 1. Tenant schedules visit
        res = tenant_client.post(
            "/api/v1/tenants/visits/",
            {
                "propertyId": str(prop.id),
                "selectedDay": "Tomorrow",
                "timeSlot": "Evening (5 - 8 PM)",
                "visitorName": "Kiran Kumar",
                "visitorPhone": "+919555555552",
                "sharingPreference": "2 Sharing",
                "acPreference": "Non-AC",
                "notes": "Looking for 2-sharing room with study desk",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED, res.json()
        visit_data = res.json()["data"]
        visit_id = visit_data["id"]

        assert visit_data["propertyName"] == prop.name
        assert visit_data["propertyAddress"] == prop.location_name
        assert visit_data["visitDate"] == tomorrow_date
        assert visit_data["timeSlot"] == "Evening (5 - 8 PM)"
        assert visit_data["visitorName"] == "Kiran Kumar"
        assert visit_data["visitorPhone"] == "+919555555552"
        assert visit_data["status"] == "SCHEDULED"

        # 2. Tenant views their visits
        t_visits = tenant_client.get("/api/v1/tenants/me/visits/")
        assert t_visits.status_code == status.HTTP_200_OK
        t_list = t_visits.json()["data"]
        assert len(t_list) == 1
        assert t_list[0]["id"] == visit_id

        # 3. Owner views scheduled visits
        o_visits = owner_client.get("/api/v1/owners/visits/")
        assert o_visits.status_code == status.HTTP_200_OK
        o_list = o_visits.json()["data"]
        assert len(o_list) == 1
        assert o_list[0]["id"] == visit_id
        assert o_list[0]["visitorName"] == "Kiran Kumar"
        assert o_list[0]["visitorPhone"] == "+919555555552"

        # 4. Owner marks visit as COMPLETED
        update_res = owner_client.patch(
            f"/api/v1/owners/visits/{visit_id}/",
            {"status": "Completed", "adminNote": "Prospect visited, showed room 102."},
            format="json",
        )
        assert update_res.status_code == status.HTTP_200_OK
        assert update_res.json()["data"]["status"] == "COMPLETED"
        assert update_res.json()["data"]["adminNote"] == "Prospect visited, showed room 102."

        # 5. Check in DB
        db_visit = TenantScheduledVisit.objects.get(id=visit_id)
        assert db_visit.status == TenantScheduledVisit.Status.COMPLETED
        assert db_visit.admin_note == "Prospect visited, showed room 102."

    def test_past_visit_date_is_rejected(self, visit_test_setup):
        """Validates that a visit cannot be scheduled for a past date."""
        tenant_client = make_client_for_user(visit_test_setup["tenant_user"], User.Role.TENANT)
        prop = visit_test_setup["prop"]

        yesterday = (date.today() - timedelta(days=1)).strftime("%Y-%m-%d")

        res = tenant_client.post(
            "/api/v1/tenants/visits/",
            {
                "propertyId": str(prop.id),
                "visitDate": yesterday,
                "timeSlot": "Morning (9 - 12 PM)",
                "visitorPhone": "+919555555552",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_tenant_can_cancel_scheduled_visit(self, visit_test_setup):
        """Tenant can cancel their own scheduled visit."""
        tenant_client = make_client_for_user(visit_test_setup["tenant_user"], User.Role.TENANT)
        prop = visit_test_setup["prop"]

        res = tenant_client.post(
            "/api/v1/tenants/visits/",
            {
                "propertyId": str(prop.id),
                "selectedDay": "Tomorrow",
                "timeSlot": "Morning (9 - 12 PM)",
                "visitorPhone": "+919555555552",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED
        visit_id = res.json()["data"]["id"]

        cancel_res = tenant_client.post(
            f"/api/v1/tenants/visits/{visit_id}/cancel/",
            {"reason": "Change of plans"},
            format="json",
        )
        assert cancel_res.status_code == status.HTTP_200_OK
        assert cancel_res.json()["data"]["status"] == "CANCELLED"

    def test_tenant_can_reschedule_visit(self, visit_test_setup):
        """Tenant can reschedule their scheduled visit to a new date and slot."""
        tenant_client = make_client_for_user(visit_test_setup["tenant_user"], User.Role.TENANT)
        prop = visit_test_setup["prop"]

        res = tenant_client.post(
            "/api/v1/tenants/visits/",
            {
                "propertyId": str(prop.id),
                "selectedDay": "Tomorrow",
                "timeSlot": "Morning (9 - 12 PM)",
                "visitorPhone": "+919555555552",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED
        visit_id = res.json()["data"]["id"]

        new_date = (date.today() + timedelta(days=3)).strftime("%Y-%m-%d")
        reschedule_res = tenant_client.post(
            f"/api/v1/tenants/visits/{visit_id}/reschedule/",
            {
                "visitDate": new_date,
                "timeSlot": "Afternoon (12 - 4 PM)",
                "notes": "Postponed by 2 days",
            },
            format="json",
        )
        assert reschedule_res.status_code == status.HTTP_200_OK
        updated_data = reschedule_res.json()["data"]
        assert updated_data["visitDate"] == new_date
        assert updated_data["timeSlot"] == "Afternoon (12 - 4 PM)"
        assert updated_data["status"] == "SCHEDULED"

    def test_visit_scheduled_by_property_name_appears_in_owner_screen(self, visit_test_setup):
        """When a tenant schedules a visit using property name or code, it correctly links to owner."""
        tenant_client = make_client_for_user(visit_test_setup["tenant_user"], User.Role.TENANT)
        owner_client = make_client_for_user(visit_test_setup["owner_user"], User.Role.OWNER)
        prop = visit_test_setup["prop"]

        # 1. Schedule with propertyName
        res = tenant_client.post(
            "/api/v1/tenants/visits/",
            {
                "propertyName": prop.name,
                "selectedDay": "Tomorrow",
                "timeSlot": "Morning (9 - 12 PM)",
                "visitorName": "Real Tenant Name",
                "visitorPhone": "+919888877776",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED, res.json()
        visit_id = res.json()["data"]["id"]
        assert res.json()["data"]["visitorName"] == "Real Tenant Name"
        assert res.json()["data"]["visitorPhone"] == "+919888877776"

        # 2. Verify owner immediately receives this visit in their visits list
        owner_res = owner_client.get("/api/v1/owners/visits/")
        assert owner_res.status_code == status.HTTP_200_OK
        visits_list = owner_res.json()["data"]
        matching = [v for v in visits_list if v["id"] == visit_id]
        assert len(matching) == 1
        assert matching[0]["visitorName"] == "Real Tenant Name"
        assert matching[0]["visitorPhone"] == "+919888877776"
        assert matching[0]["propertyName"] == prop.name
