"""Tests for Payments domain and PaymentTransaction model."""
from decimal import Decimal
import pytest
from apps.identity.models import User
from apps.owners.models import Owner
from apps.payments.infrastructure.models import PaymentTransaction
from apps.payments.services import (
    process_move_in_payment_use_case,
    record_refund_transaction_use_case,
)
from apps.properties.models import Property
from apps.tenants.models import Tenant, TenantJoiningRequest


@pytest.fixture
def payment_setup(db):
    owner_user = User.objects.create_user(
        mobile="+919876543210",
        password="Password123!",
        role=User.Role.OWNER,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    owner = Owner.objects.create(
        user=owner_user,
        mobile_number="+919876543210",
        full_name="Payment Test Owner",
    )
    property_obj = Property.objects.create(
        owner=owner,
        name="Payment Test Property",
        property_code="PRP-PAY-01",
        basic_rent=8000,
    )
    tenant_user = User.objects.create_user(
        mobile="+919123456789",
        password="Password123!",
        role=User.Role.TENANT,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    tenant = Tenant.objects.create(
        user=tenant_user,
        mobile_number="+919123456789",
        full_name="Payment Test Tenant",
    )
    req = TenantJoiningRequest.objects.create(
        tenant=tenant,
        owner=owner,
        property=property_obj,
        check_in_date="2026-12-01",
        status=TenantJoiningRequest.Status.APPROVED,
        id_proof_status=TenantJoiningRequest.IDProofStatus.APPROVED,
        monthly_rent=8000,
    )
    return {
        "owner_user": owner_user,
        "owner": owner,
        "tenant_user": tenant_user,
        "tenant": tenant,
        "property": property_obj,
        "request": req,
    }


@pytest.mark.django_db
class TestPaymentTransactions:
    def test_process_move_in_payment_creates_payment_transaction(self, payment_setup):
        tenant_user = payment_setup["tenant_user"]
        req = payment_setup["request"]

        updated_req = process_move_in_payment_use_case(
            user=tenant_user,
            request_id=str(req.id),
            payment_type="Advance",
            paid_amount="2000.00",
            transaction_id="TXN-TEST-12345",
            payment_proof_image="https://example.com/receipt.jpg",
        )

        assert updated_req.payment_status == TenantJoiningRequest.PaymentStatus.ADVANCE_PAID
        assert updated_req.paid_amount == Decimal("2000.00")
        assert updated_req.payment_transaction_id == "TXN-TEST-12345"

        # Verify transaction record created in PaymentTransaction table
        txn = PaymentTransaction.objects.filter(transaction_id="TXN-TEST-12345").first()
        assert txn is not None
        assert txn.amount == Decimal("2000.00")
        assert txn.tenant == payment_setup["tenant"]
        assert txn.joining_request == req
        assert txn.transaction_type == PaymentTransaction.TransactionType.PAYMENT
        assert txn.status == PaymentTransaction.Status.SUCCESS

    def test_record_refund_transaction(self, payment_setup):
        owner_user = payment_setup["owner_user"]
        tenant_user = payment_setup["tenant_user"]
        req = payment_setup["request"]

        # First pay
        process_move_in_payment_use_case(
            user=tenant_user,
            request_id=str(req.id),
            payment_type="Full",
            paid_amount="8000.00",
            transaction_id="TXN-FULL-8888",
        )

        # Then issue refund
        refund_txn = record_refund_transaction_use_case(
            user=owner_user,
            request_id=str(req.id),
            refund_amount="8000.00",
            refund_notes="Owner approved full security deposit refund",
        )

        assert refund_txn is not None
        assert refund_txn.transaction_type == PaymentTransaction.TransactionType.REFUND
        assert refund_txn.amount == Decimal("8000.00")
        assert refund_txn.status == PaymentTransaction.Status.SUCCESS

        req.refresh_from_db()
        assert req.payment_status == TenantJoiningRequest.PaymentStatus.REFUND_COMPLETED
