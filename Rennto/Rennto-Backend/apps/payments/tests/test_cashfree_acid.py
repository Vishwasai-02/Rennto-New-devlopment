"""Unit & integration tests for Cashfree PG v2023-08-01, ACID transactions & balance calculations."""
from __future__ import annotations

import base64
import hashlib
import hmac
import json
from decimal import Decimal
from unittest.mock import patch

from django.test import TestCase, override_settings

from apps.identity.models import User
from apps.owners.models import Owner
from apps.payments.infrastructure.models import (
    PaymentOrder,
    PaymentTransaction,
    PaymentWebhookEvent,
)
from apps.payments.services import (
    create_cashfree_order_use_case,
    process_cashfree_webhook_use_case,
    verify_cashfree_order_use_case,
)
from apps.properties.models import Property
from apps.tenants.models import Tenant, TenantJoiningRequest


class CashfreePaymentAcidTests(TestCase):
    def setUp(self):
        self.owner_user = User.objects.create_user(
            mobile="+919876500001",
            password="Password123!",
            role=User.Role.OWNER,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.owner = Owner.objects.create(
            user=self.owner_user,
            mobile_number="+919876500001",
            full_name="Test Owner",
        )
        self.prop = Property.objects.create(
            owner=self.owner,
            name="Cashfree Test Hostel",
            property_code="PRP-CF-01",
            basic_rent=8000,
        )
        self.tenant_user = User.objects.create_user(
            mobile="+919876500002",
            password="Password123!",
            role=User.Role.TENANT,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.tenant = Tenant.objects.create(
            user=self.tenant_user,
            mobile_number="+919876500002",
            full_name="Test Tenant",
        )
        self.req = TenantJoiningRequest.objects.create(
            tenant=self.tenant,
            owner=self.owner,
            property=self.prop,
            check_in_date="2026-12-20",
            status=TenantJoiningRequest.Status.APPROVED,
            id_proof_status=TenantJoiningRequest.IDProofStatus.APPROVED,
            monthly_rent=Decimal("8000.00"),
        )

    @override_settings(
        CASHFREE_APP_ID="test_app",
        CASHFREE_SECRET_KEY="test_secret_key",
        CASHFREE_ENV="sandbox",
    )
    @patch("apps.payments.application.use_cases.CashfreeClient.get_order_payments")
    @patch("apps.payments.application.use_cases.CashfreeClient.get_order")
    @patch("apps.payments.application.use_cases.CashfreeClient.create_order")
    def test_cashfree_accumulates_advance_and_remaining_balance(
        self, mock_create, mock_get_order, mock_get_payments
    ):
        # 1. Advance token payment (₹2,000)
        mock_create.return_value = {
            "cf_order_id": "cf_adv_1",
            "payment_session_id": "session_adv_1",
            "order_status": "ACTIVE",
        }
        res1 = create_cashfree_order_use_case(
            self.tenant_user,
            {"joiningRequestId": str(self.req.id), "paymentType": "Advance"},
        )
        self.assertEqual(res1["amount"], 2000.0)
        self.assertEqual(res1["gateway"], "CASHFREE")

        mock_get_order.return_value = {
            "cf_order_id": "cf_adv_1",
            "order_id": res1["orderId"],
            "order_amount": 2000.00,
            "order_status": "PAID",
        }
        mock_get_payments.return_value = [
            {"cf_payment_id": "cf_pay_adv_1", "payment_status": "SUCCESS", "payment_amount": 2000.00}
        ]
        v1 = verify_cashfree_order_use_case(self.tenant_user, res1["orderId"])
        self.assertEqual(v1["status"], "PAID")
        self.assertEqual(v1["remainingBalance"], 6000.0)

        self.req.refresh_from_db()
        self.assertEqual(self.req.paid_amount, Decimal("2000.00"))
        self.assertEqual(self.req.payment_status, TenantJoiningRequest.PaymentStatus.ADVANCE_PAID)

        # 2. Remaining balance payment (₹6,000) — must accumulate to ₹8,000!
        mock_create.return_value = {
            "cf_order_id": "cf_bal_2",
            "payment_session_id": "session_bal_2",
            "order_status": "ACTIVE",
        }
        res2 = create_cashfree_order_use_case(
            self.tenant_user,
            {"joiningRequestId": str(self.req.id), "paymentType": "Full"},
        )
        self.assertEqual(res2["amount"], 6000.0)

        mock_get_order.return_value = {
            "cf_order_id": "cf_bal_2",
            "order_id": res2["orderId"],
            "order_amount": 6000.00,
            "order_status": "PAID",
        }
        mock_get_payments.return_value = [
            {"cf_payment_id": "cf_pay_bal_2", "payment_status": "SUCCESS", "payment_amount": 6000.00}
        ]
        v2 = verify_cashfree_order_use_case(self.tenant_user, res2["orderId"])
        self.assertEqual(v2["status"], "PAID")
        self.assertEqual(v2["remainingBalance"], 0.0)
        self.assertIn("paymentDetails", v2)
        self.assertIn("tenantDetails", v2)

        self.req.refresh_from_db()
        self.assertEqual(self.req.paid_amount, Decimal("8000.00"))
        self.assertEqual(self.req.payment_status, TenantJoiningRequest.PaymentStatus.FULLY_PAID)

    @override_settings(
        CASHFREE_APP_ID="test_app",
        CASHFREE_SECRET_KEY="test_secret_key",
        CASHFREE_ENV="sandbox",
    )
    @patch("apps.payments.application.use_cases.CashfreeClient.get_order_payments")
    @patch("apps.payments.application.use_cases.CashfreeClient.get_order")
    @patch("apps.payments.application.use_cases.CashfreeClient.create_order")
    def test_cashfree_verifies_idempotently(
        self, mock_create, mock_get_order, mock_get_payments
    ):
        mock_create.return_value = {
            "cf_order_id": "cf_12345",
            "payment_session_id": "session_abc",
            "order_status": "ACTIVE",
        }
        order_res = create_cashfree_order_use_case(
            self.tenant_user,
            {"joiningRequestId": str(self.req.id), "paymentType": "Advance"},
        )
        self.assertEqual(order_res["paymentSessionId"], "session_abc")
        self.assertEqual(order_res["amount"], 2000.0)
        self.assertEqual(order_res["status"], "PENDING")

        mock_get_order.return_value = {
            "cf_order_id": "cf_12345",
            "order_id": order_res["orderId"],
            "order_amount": 2000.00,
            "order_status": "PAID",
        }
        mock_get_payments.return_value = [
            {"cf_payment_id": "cf_pay_999", "payment_status": "SUCCESS", "payment_amount": 2000.00}
        ]

        v1 = verify_cashfree_order_use_case(self.tenant_user, order_res["orderId"])
        self.assertEqual(v1["status"], "PAID")
        self.assertFalse(v1["alreadyVerified"])

        # Second verify must be idempotent and NOT double-credit paid_amount
        v2 = verify_cashfree_order_use_case(self.tenant_user, order_res["orderId"])
        self.assertTrue(v2["alreadyVerified"])

        self.req.refresh_from_db()
        self.assertEqual(self.req.paid_amount, Decimal("2000.00"))
        self.assertEqual(
            PaymentTransaction.objects.filter(
                order__order_id=order_res["orderId"],
                status=PaymentTransaction.Status.SUCCESS,
            ).count(),
            1,
        )

    @override_settings(
        CASHFREE_APP_ID="test_app",
        CASHFREE_SECRET_KEY="test_secret_key",
        CASHFREE_ENV="sandbox",
    )
    def test_cashfree_webhook_signature_and_idempotency(self):
        order = PaymentOrder.objects.create(
            order_id="ORD-WEBHOOK-1",
            tenant=self.tenant,
            owner=self.owner,
            property=self.prop,
            joining_request=self.req,
            payment_type="Advance",
            expected_amount=Decimal("2000.00"),
            gateway_name="CASHFREE",
            is_bypass=False,
            status=PaymentOrder.Status.PENDING,
        )
        payload = {
            "type": "PAYMENT_SUCCESS_WEBHOOK",
            "data": {
                "order": {"order_id": "ORD-WEBHOOK-1", "order_amount": 2000.00},
                "payment": {"cf_payment_id": "cf_wh_1", "payment_status": "SUCCESS", "payment_amount": 2000.00},
            },
        }
        raw_body = json.dumps(payload).encode("utf-8")
        ts = "1700000000"
        sig = base64.b64encode(
            hmac.new(b"test_secret_key", ts.encode("utf-8") + raw_body, hashlib.sha256).digest()
        ).decode("utf-8")
        headers = {"x-webhook-timestamp": ts, "x-webhook-signature": sig}

        r1 = process_cashfree_webhook_use_case(raw_body, headers)
        self.assertFalse(r1["duplicate"])

        r2 = process_cashfree_webhook_use_case(raw_body, headers)
        self.assertTrue(r2["duplicate"])

        order.refresh_from_db()
        self.assertEqual(order.status, PaymentOrder.Status.PAID)
        self.assertEqual(PaymentWebhookEvent.objects.filter(order=order, processed=True).count(), 1)
        self.req.refresh_from_db()
        self.assertEqual(self.req.paid_amount, Decimal("2000.00"))
