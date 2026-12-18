"""Integration tests for Phase 3 APIs: expenses, owner payments, notifications, invoices, vacate, hostel-change, and pagination."""
from datetime import date
import pytest
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.identity.models import User
from apps.owners.models import Owner
from apps.payments.models import PaymentTransaction
from apps.properties.models import Property
from apps.tenants.models import Tenant, TenantJoiningRequest


def _auth_client(user: User, role: str) -> APIClient:
    client = APIClient()
    token = RefreshToken.for_user(user)
    token["role"] = role
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return client


@pytest.mark.django_db
class TestPhase3Apis:
    def setup_method(self):
        self.owner_user = User.objects.create_user(
            mobile="+919800001111",
            password="Password123!",
            role=User.Role.OWNER,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.owner = Owner.objects.create(
            user=self.owner_user,
            mobile_number="+919800001111",
            full_name="Owner One",
        )
        self.other_owner_user = User.objects.create_user(
            mobile="+919800002222",
            password="Password123!",
            role=User.Role.OWNER,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.other_owner = Owner.objects.create(
            user=self.other_owner_user,
            mobile_number="+919800002222",
            full_name="Owner Two",
        )
        self.prop = Property.objects.create(
            owner=self.owner,
            name="Green Valley PG",
            status=Property.Status.ACTIVE,
            basic_rent=6000,
        )
        self.tenant_user = User.objects.create_user(
            mobile="+919800003333",
            password="Password123!",
            role=User.Role.TENANT,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.tenant = Tenant.objects.create(
            user=self.tenant_user,
            mobile_number="+919800003333",
            full_name="Tenant One",
        )
        self.joining_req = TenantJoiningRequest.objects.create(
            tenant=self.tenant,
            property=self.prop,
            owner=self.owner,
            check_in_date=date.today(),
            status=TenantJoiningRequest.Status.APPROVED,
            floor="Floor 1",
            room_number="101",
            bed_number="Bed 1",
        )
        self.tx = PaymentTransaction.objects.create(
            transaction_id="TXN-PHASE3-001",
            tenant=self.tenant,
            joining_request=self.joining_req,
            property=self.prop,
            amount=6000,
            status=PaymentTransaction.Status.PENDING,
        )

    def test_owner_expenses_crud_and_authorization(self):
        owner_client = _auth_client(self.owner_user, "OWNER")
        other_client = _auth_client(self.other_owner_user, "OWNER")

        create_res = owner_client.post(
            "/api/add-expense/",
            {"category": "Electricity", "amount": 2500, "date": "2026-12-10", "description": "EB Bill"},
            format="json",
        )
        assert create_res.status_code == status.HTTP_201_CREATED
        exp_id = create_res.json()["data"]["id"]

        list_res = owner_client.get(f"/api/owner-expenses/{self.owner.mobile_number}/")
        assert list_res.status_code == status.HTTP_200_OK
        assert len(list_res.json()["expenses"]) == 1
        assert "pagination" in list_res.json()

        upd_res = owner_client.put(
            f"/api/update-expense/{exp_id}/",
            {"amount": 3000, "description": "Updated EB Bill"},
            format="json",
        )
        assert upd_res.status_code == status.HTTP_200_OK
        assert upd_res.json()["data"]["amount"] == 3000.0

        # Cross-owner access blocked
        forbidden = other_client.get(f"/api/owner-expenses/{self.owner.mobile_number}/")
        assert forbidden.status_code == status.HTTP_403_FORBIDDEN

    def test_owner_payments_update_and_tenant_notification(self):
        owner_client = _auth_client(self.owner_user, "OWNER")

        pay_list = owner_client.get(f"/api/owner-payments/{self.owner.mobile_number}/")
        assert pay_list.status_code == status.HTTP_200_OK
        assert len(pay_list.json()["data"]) >= 1
        assert "pagination" in pay_list.json()

        upd = owner_client.post(
            "/api/update-payment/",
            {"txn_ref": "TXN-PHASE3-001", "status": "SUCCESS"},
            format="json",
        )
        assert upd.status_code == status.HTTP_200_OK
        self.tx.refresh_from_db()
        assert self.tx.status == PaymentTransaction.Status.SUCCESS

        notif = owner_client.post(
            "/api/send-tenant-notification/",
            {"tenantPhone": self.tenant.mobile_number, "title": "Reminder", "message": "Rent due soon"},
            format="json",
        )
        assert notif.status_code == status.HTTP_200_OK
        assert notif.json()["data"]["sent"] is True

    def test_rent_invoices_and_payment_orders(self):
        tenant_client = _auth_client(self.tenant_user, "TENANT")

        inv_res = tenant_client.get("/api/v1/rent/invoices/")
        assert inv_res.status_code == status.HTTP_200_OK
        assert len(inv_res.json()["data"]) == 1
        assert "pagination" in inv_res.json()

        ord_res = tenant_client.post(
            "/api/v1/payments/orders/",
            {"amount": 6000, "joiningRequestId": str(self.joining_req.id)},
            format="json",
        )
        assert ord_res.status_code == status.HTTP_201_CREATED
        assert ord_res.json()["data"]["orderId"].startswith("ORD-")

    def test_legacy_vacate_and_hostel_change_compatibility_routes(self):
        tenant_client = _auth_client(self.tenant_user, "TENANT")
        owner_client = _auth_client(self.owner_user, "OWNER")

        # Create a Vacate Notice and a Room Change request
        vac_create = tenant_client.post(
            "/api/v1/tenants/stay-requests/",
            {"requestType": "Vacate Notice", "effectiveDate": "2026-12-30", "reason": "Relocating"},
            format="json",
        )
        assert vac_create.status_code == status.HTTP_201_CREATED
        vac_id = vac_create.json()["data"]["id"]

        rc_create = tenant_client.post(
            "/api/v1/tenants/stay-requests/",
            {
                "type": "Room Change",
                "requestedFloor": "Floor 1",
                "requestedRoom": "102",
                "requestedBed": "Bed 2",
                "reason": "Need bigger room",
            },
            format="json",
        )
        assert rc_create.status_code == status.HTTP_201_CREATED
        rc_id = rc_create.json()["data"]["id"]

        # Legacy vacate list & action
        vac_list = owner_client.get(f"/api/vacate/requests/?owner_phone={self.owner.mobile_number}")
        assert vac_list.status_code == status.HTTP_200_OK
        assert len(vac_list.json()["requests"]) == 1

        vac_act = owner_client.post(f"/api/vacate/requests/{vac_id}/action/", {"action": "approve"}, format="json")
        assert vac_act.status_code == status.HTTP_200_OK
        assert vac_act.json()["data"]["status"] == "Approved"

        # Legacy hostel-change list & reject (includes both Room Change + Book Hostel joining request)
        hc_list = owner_client.get(f"/api/hostel-change/all/{self.owner.mobile_number}/?status=all")
        assert hc_list.status_code == status.HTTP_200_OK
        hc_ids = {item["id"] for item in hc_list.json()["requests"]}
        assert str(rc_id) in hc_ids
        assert str(self.joining_req.id) in hc_ids

        # Service Desk joining requests also includes the same joining request
        sd_list = owner_client.get("/api/v1/owners/joining-requests/")
        assert sd_list.status_code == status.HTTP_200_OK
        assert str(self.joining_req.id) in {item["id"] for item in sd_list.json()["data"]}

        hc_rej = owner_client.post(
            f"/api/hostel-change/reject/{rc_id}/",
            {"rejection_reason": "Room unavailable"},
            format="json",
        )
        assert hc_rej.status_code == status.HTTP_200_OK
        assert hc_rej.json()["data"]["status"] == "Rejected"

    def test_properties_list_is_paginated(self):
        client = APIClient()
        res = client.get("/api/v1/properties/?page=0&size=5")
        assert res.status_code == status.HTTP_200_OK
        body = res.json()
        assert "pagination" in body
        assert body["pagination"]["page"] == 0
        assert body["pagination"]["size"] == 5
