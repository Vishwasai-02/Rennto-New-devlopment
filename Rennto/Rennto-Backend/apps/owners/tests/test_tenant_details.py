"""Tests for Owner Tenant Details endpoint (Aadhaar front/back, payments, vacated date & time)."""
from datetime import date
from decimal import Decimal
from django.test import TestCase
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.identity.models import User
from apps.owners.models import Owner
from apps.payments.infrastructure.models import PaymentTransaction
from apps.properties.models import Property
from apps.tenants.models import Tenant, TenantJoiningRequest


class OwnerTenantDetailsTestCase(TestCase):
    def setUp(self):
        self.owner_user = User.objects.create_user(
            mobile="+919876540001",
            password="Password123!",
            role=User.Role.OWNER,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.owner = Owner.objects.create(
            user=self.owner_user,
            mobile_number="+919876540001",
            full_name="Test Owner",
            is_verified=True,
        )
        self.prop = Property.objects.create(
            owner=self.owner,
            name="Sunrise Hostel",
            property_code="PRP-9876540001",
            stay_type="Hostel",
            stay_category="Boys",
            basic_rent=Decimal("7500.00"),
            security_deposit=Decimal("5000.00"),
            layout_data=[
                {
                    "id": "floor-1",
                    "name": "Floor 1",
                    "floorNumber": 1,
                    "rooms": [
                        {"id": "rm-101", "roomNo": "101", "bedCount": 2, "beds": 2, "tenants": []}
                    ],
                }
            ],
        )

        self.tenant_user = User.objects.create_user(
            mobile="+919988776655",
            password="Password123!",
            role=User.Role.TENANT,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.tenant = Tenant.objects.create(
            user=self.tenant_user,
            mobile_number="+919988776655",
            full_name="Ramesh Kumar",
            aadhaar_number="123456789012",
            current_property_name="Sunrise Hostel",
            current_room="101",
            current_bed="Bed 1",
            is_verified=True,
        )
        self.joining_req = TenantJoiningRequest.objects.create(
            tenant=self.tenant,
            property=self.prop,
            owner=self.owner,
            floor="Floor 1",
            room_number="101",
            bed_number="Bed 1",
            check_in_date=date(2026, 11, 1),
            check_in_time="10:15 AM",
            room_ac_type=TenantJoiningRequest.ACType.AC,
            sharing="2 Sharing",
            monthly_rent=Decimal("7500.00"),
            status=TenantJoiningRequest.Status.APPROVED,
            aadhaar_number="123456789012",
            aadhaar_front_image="https://cdn.example.com/aadhaar_front.jpg",
            aadhaar_back_image="https://cdn.example.com/aadhaar_back.jpg",
            id_proof_status=TenantJoiningRequest.IDProofStatus.APPROVED,
            payment_status=TenantJoiningRequest.PaymentStatus.FULLY_PAID,
            payment_type=TenantJoiningRequest.PaymentType.FULL,
            paid_amount=Decimal("7500.00"),
            payment_proof_image="https://cdn.example.com/movein_receipt.jpg",
        )
        PaymentTransaction.objects.create(
            transaction_id="TXN-DEPOSIT-1",
            tenant=self.tenant,
            joining_request=self.joining_req,
            property=self.prop,
            amount=Decimal("5000.00"),
            transaction_type=PaymentTransaction.TransactionType.PAYMENT,
            payment_type=PaymentTransaction.PaymentType.SECURITY_DEPOSIT,
            payment_method=PaymentTransaction.PaymentMethod.UPI,
            status=PaymentTransaction.Status.SUCCESS,
        )
        PaymentTransaction.objects.create(
            transaction_id="TXN-RENT-1",
            tenant=self.tenant,
            joining_request=self.joining_req,
            property=self.prop,
            amount=Decimal("7500.00"),
            transaction_type=PaymentTransaction.TransactionType.PAYMENT,
            payment_type=PaymentTransaction.PaymentType.RENT,
            payment_method=PaymentTransaction.PaymentMethod.CASH,
            status=PaymentTransaction.Status.SUCCESS,
        )

        token = RefreshToken.for_user(self.owner_user)
        self.client = APIClient()
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")

    def test_owner_tenant_details_returns_aadhaar_front_back_payments_and_vacate_time(self):
        # 1. Verify active tenant includes Aadhaar front & back + full payment history
        res = self.client.get("/api/v1/owners/tenants/details/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        data = res.json()["data"]
        self.assertEqual(len(data["tenants"]), 1)
        t = data["tenants"][0]
        self.assertEqual(t["aadhaarFrontImage"], "https://cdn.example.com/aadhaar_front.jpg")
        self.assertEqual(t["aadhaarBackImage"], "https://cdn.example.com/aadhaar_back.jpg")
        self.assertEqual(t["roomAcType"], "AC")
        self.assertEqual(t["sharing"], "2 Sharing")
        self.assertEqual(t["checkIn"], "2026-11-01")
        self.assertEqual(t["checkInTime"], "10:15 AM")
        self.assertEqual(t["totalPaid"], 12500.0)
        self.assertEqual(t["securityDepositPaid"], 5000.0)
        self.assertEqual(len(t["paymentHistory"]), 2)

        # 2. Record vacate date & time -> tenant becomes Vacated while retaining Aadhaar docs & payments
        vac_res = self.client.post(
            "/api/v1/owners/tenants/vacate/",
            {
                "phone": "+919988776655",
                "vacatedDate": "2026-12-10",
                "vacatedTime": "11:30 AM",
                "markVacated": True,
            },
            format="json",
        )
        self.assertEqual(vac_res.status_code, status.HTTP_200_OK)
        self.assertEqual(vac_res.json()["data"]["vacatedDate"], "2026-12-10")
        self.assertEqual(vac_res.json()["data"]["vacatedTime"], "11:30 AM")

        # 3. Verify vacated tenant still keeps Aadhaar front/back, payments, vacatedDate, vacatedTime
        res2 = self.client.get("/api/v1/owners/tenants/details/")
        self.assertEqual(res2.status_code, status.HTTP_200_OK)
        tenants2 = res2.json()["data"]["tenants"]
        self.assertEqual(len(tenants2), 1)
        vt = tenants2[0]
        self.assertTrue(vt["isVacated"])
        self.assertEqual(vt["vacatedDate"], "2026-12-10")
        self.assertEqual(vt["vacatedTime"], "11:30 AM")
        self.assertEqual(vt["roomAcType"], "AC")
        self.assertEqual(vt["sharing"], "2 Sharing")
        self.assertEqual(vt["checkInTime"], "10:15 AM")
        self.assertEqual(vt["aadhaarFrontImage"], "https://cdn.example.com/aadhaar_front.jpg")
        self.assertEqual(vt["aadhaarBackImage"], "https://cdn.example.com/aadhaar_back.jpg")
        self.assertEqual(vt["totalPaid"], 12500.0)
        self.assertEqual(vt["paymentCount"], 2)
        self.assertEqual(vt["successfulPaymentCount"], 2)
        self.assertEqual(len(vt["paymentHistory"]), 2)
        for p in vt["paymentHistory"]:
            self.assertTrue(p["receiptNumber"].startswith("REC-"))
            self.assertEqual(p["paymentProofImage"], "https://cdn.example.com/movein_receipt.jpg")
