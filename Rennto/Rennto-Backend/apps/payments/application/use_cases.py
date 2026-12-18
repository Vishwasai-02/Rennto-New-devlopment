"""Application use cases for Payments bounded context (Cashfree PG v2023-08-01 + ACID)."""
from __future__ import annotations

import calendar
from datetime import date, datetime
from decimal import Decimal
import json
from typing import Any, Dict, List, Optional, Tuple
import uuid
from django.conf import settings
from django.db import transaction
from django.utils import timezone

from apps.core.cache_utils import invalidate_cache_keys, owner_payments_cache_key, tenant_stay_cache_key
from apps.core.models import DomainEventOutbox
from apps.core.realtime import mark_live_event_updated
from apps.payments.infrastructure.models import (
    PaymentOrder,
    PaymentTransaction,
    PaymentWebhookEvent,
)
from apps.payments.infrastructure.repositories import PaymentTransactionRepository
from apps.tenants.models import Tenant, TenantJoiningRequest
from apps.tenants.repositories import TenantRepository
from integrations.payments.cashfree import CashfreeClient
from shared.exceptions import (
    AuthorizationError,
    ResourceNotFoundError,
    ValidationError,
)


def _resolve_tenant(user: Any) -> Tenant:
    tenant = TenantRepository.get_by_user(user)
    if not tenant and getattr(user, "mobile", None):
        tenant = Tenant.objects.filter(mobile_number=user.mobile, is_deleted=False).first()
    if not tenant:
        raise AuthorizationError(message="Tenant profile not found.")
    return tenant


def _resolve_owner_for_request(req: Optional[TenantJoiningRequest]):
    if not req:
        return None
    if req.owner_id:
        return req.owner
    if req.property_id and getattr(req.property, "owner_id", None):
        return req.property.owner
    return None


def _compute_expected_amount(
    joining_req: Optional[TenantJoiningRequest],
    payment_type: str,
    requested_amount: Optional[Any],
) -> Decimal:
    """
    Server-side authoritative amount calculation.
    - If a joining_request is linked with monthly_rent > 0:
      * Advance: min(2000, remaining) (or requested_amount if within (0, remaining]).
      * Full / Rent: remaining balance (monthly_rent - paid_amount) if > 0 else monthly_rent.
    - Otherwise uses validated requested_amount > 0.
    """
    parsed_requested: Optional[Decimal] = None
    if requested_amount is not None and str(requested_amount).strip() != "":
        try:
            parsed_requested = Decimal(str(requested_amount)).quantize(Decimal("0.01"))
        except Exception:
            raise ValidationError(message="Valid payment amount is required.")
        if parsed_requested <= Decimal("0.00"):
            raise ValidationError(message="Payment amount must be greater than 0.")

    if not joining_req:
        if parsed_requested is None:
            raise ValidationError(message="Payment amount is required.")
        return parsed_requested

    monthly_rent = Decimal(str(joining_req.monthly_rent or 0)).quantize(Decimal("0.01"))
    already_paid = Decimal(str(joining_req.paid_amount or 0)).quantize(Decimal("0.01"))
    remaining = max(Decimal("0.00"), monthly_rent - already_paid)

    if monthly_rent <= Decimal("0.00"):
        if parsed_requested is None:
            raise ValidationError(message="Payment amount is required.")
        return parsed_requested

    if remaining <= Decimal("0.00"):
        raise ValidationError(message="This joining request has no remaining balance due.")

    clean_type = str(payment_type or "Rent").strip().lower()
    if clean_type == "advance":
        default_advance = min(Decimal("2000.00"), remaining)
        if parsed_requested is not None:
            if parsed_requested > remaining:
                raise ValidationError(
                    message=f"Payment amount cannot exceed remaining balance of ₹{remaining}."
                )
            return parsed_requested
        return default_advance

    if clean_type == "full":
        return remaining

    # Monthly rent / balance payment
    if parsed_requested is not None:
        if parsed_requested > remaining:
            raise ValidationError(
                message=f"Payment amount cannot exceed remaining balance of ₹{remaining}."
            )
        return parsed_requested
    return remaining


def _compute_next_due_date(
    check_in_date_str: str = "",
    is_paid_in_full: bool = True,
    reference_dt: Optional[datetime] = None,
) -> Tuple[str, str]:
    """
    Calculate the next month's specific due date based on check-in day (or current payment day).
    Returns (iso_date 'YYYY-MM-DD', display_date 'DD MMM YYYY').
    """
    today = (reference_dt or timezone.now()).date()
    check_in_day = today.day
    check_in_date: Optional[date] = None

    raw = str(check_in_date_str or "").strip()
    if raw and raw.lower() != "immediate":
        date_part = raw.split("T")[0]
        for fmt in ("%Y-%m-%d", "%d/%m/%Y", "%d-%m-%Y"):
            try:
                check_in_date = datetime.strptime(date_part, fmt).date()
                check_in_day = check_in_date.day
                break
            except ValueError:
                continue

    if not is_paid_in_full and check_in_date:
        return check_in_date.isoformat(), check_in_date.strftime("%d %b %Y")

    if check_in_date and check_in_date >= today:
        target_year = check_in_date.year
        target_month = check_in_date.month + 1
    else:
        target_year = today.year
        target_month = today.month + (1 if today.day >= check_in_day else 0)

    if target_month > 12:
        target_year += (target_month - 1) // 12
        target_month = ((target_month - 1) % 12) + 1

    max_day = calendar.monthrange(target_year, target_month)[1]
    safe_day = min(check_in_day, max_day)
    next_due = date(target_year, target_month, safe_day)
    return next_due.isoformat(), next_due.strftime("%d %b %Y")


def _build_payment_receipt_payload(
    order: PaymentOrder,
    tx: Optional[PaymentTransaction] = None,
) -> Dict[str, Any]:
    """Build complete payment details, tenant details, and next month's specific due date."""
    req = order.joining_request
    tenant = order.tenant
    prop = order.property or (req.property if req else None)

    monthly_rent = Decimal(str(getattr(req, "monthly_rent", 0) or 0)).quantize(Decimal("0.01"))
    total_paid = Decimal(str(getattr(req, "paid_amount", 0) or order.paid_amount or 0)).quantize(Decimal("0.01"))
    remaining = max(Decimal("0.00"), monthly_rent - total_paid) if monthly_rent > Decimal("0.00") else Decimal("0.00")
    is_paid_in_full = (
        getattr(req, "payment_status", "") == TenantJoiningRequest.PaymentStatus.FULLY_PAID
        or (monthly_rent > Decimal("0.00") and remaining == Decimal("0.00"))
        or str(order.payment_type).lower() == "full"
    )
    next_due_iso, next_due_display = _compute_next_due_date(
        check_in_date_str=getattr(req, "check_in_date", "") if req else "",
        is_paid_in_full=is_paid_in_full,
        reference_dt=order.paid_at,
    )
    tx_id = tx.transaction_id if tx else order.order_id
    paid_at_iso = (order.paid_at or (tx.paid_at if tx else None) or timezone.now()).isoformat()

    return {
        "paymentDetails": {
            "orderId": order.order_id,
            "cfOrderId": order.cf_order_id or "",
            "transactionId": tx_id,
            "cfPaymentId": tx.gateway_payment_id if tx else "",
            "amount": float(order.paid_amount or order.expected_amount),
            "totalPaid": float(total_paid),
            "monthlyRent": float(monthly_rent),
            "remainingBalance": float(remaining),
            "currency": order.currency,
            "paymentType": order.payment_type,
            "paymentMethod": tx.payment_method if tx else "CASHFREE",
            "gatewayName": order.gateway_name,
            "status": order.status,
            "paidAt": paid_at_iso,
            "nextDueDate": next_due_iso,
            "nextDueDateDisplay": next_due_display,
            "receiptNo": f"REC-{str(tx_id).replace('TXN-', '')[:8].upper()}",
        },
        "tenantDetails": {
            "tenantId": str(tenant.id) if tenant else "",
            "tenantName": getattr(tenant, "full_name", "") or "Tenant",
            "tenantPhone": getattr(tenant, "mobile_number", "") or "",
            "propertyName": (getattr(prop, "name", "") or getattr(prop, "title", "")) if prop else "",
            "roomNumber": (getattr(req, "room_number", "") if req else "") or getattr(tenant, "current_room", "") or "",
            "bedNumber": (getattr(req, "bed_number", "") if req else "") or getattr(tenant, "current_bed", "") or "",
            "checkInDate": getattr(req, "check_in_date", "") if req else "",
        },
        "nextDueDate": next_due_iso,
        "nextDueDateDisplay": next_due_display,
        "remainingBalance": float(remaining),
    }


def _sync_joining_request_payment_atomic(
    req: TenantJoiningRequest,
    paid_delta: Decimal,
    payment_type: str,
    transaction_id: str,
    payment_method: str,
    payment_proof_image: str = "",
    now: Optional[Any] = None,
) -> None:
    """Accumulate paid_amount and update payment_status atomically inside transaction.atomic()."""
    now = now or timezone.now()
    already_paid = Decimal(str(req.paid_amount or 0)).quantize(Decimal("0.01"))
    new_paid = (already_paid + paid_delta).quantize(Decimal("0.01"))
    monthly_rent = Decimal(str(req.monthly_rent or 0)).quantize(Decimal("0.01"))

    is_full = (
        str(payment_type).lower() == "full"
        or (monthly_rent > Decimal("0.00") and new_paid >= monthly_rent)
    )
    status_val = (
        TenantJoiningRequest.PaymentStatus.FULLY_PAID
        if is_full
        else TenantJoiningRequest.PaymentStatus.ADVANCE_PAID
    )

    req.payment_type = "Full" if is_full else (payment_type or req.payment_type or "Advance")
    req.paid_amount = new_paid
    req.payment_transaction_id = transaction_id
    if payment_proof_image:
        req.payment_proof_image = payment_proof_image
    req.payment_status = status_val
    req.paid_at = now
    req.save(
        update_fields=[
            "payment_type",
            "paid_amount",
            "payment_transaction_id",
            "payment_proof_image",
            "payment_status",
            "paid_at",
            "updated_at",
        ]
    )

    if req.tenant and (req.room_number or req.bed_number):
        req.tenant.is_verified = True
        if req.property:
            req.tenant.current_property_name = (
                getattr(req.property, "name", "") or getattr(req.property, "title", "")
            )
        if req.room_number:
            req.tenant.current_room = req.room_number
        if req.bed_number:
            req.tenant.current_bed = req.bed_number
        req.tenant.save(
            update_fields=[
                "is_verified",
                "current_property_name",
                "current_room",
                "current_bed",
                "updated_at",
            ]
        )


def _finalize_order_paid_atomic(
    order: PaymentOrder,
    *,
    gateway_payment_id: str,
    payment_method: str,
    gateway_status: str,
    gateway_response: Optional[Dict[str, Any]] = None,
    notes: str = "",
) -> Tuple[PaymentOrder, PaymentTransaction]:
    """
    Idempotently transition a locked PaymentOrder to PAID, record PaymentTransaction,
    update TenantJoiningRequest, and emit DomainEventOutbox inside transaction.atomic().
    """
    if order.status == PaymentOrder.Status.PAID:
        existing_tx = (
            PaymentTransaction.objects.filter(
                order=order, status=PaymentTransaction.Status.SUCCESS
            )
            .order_by("-created_at")
            .first()
        )
        if existing_tx:
            return order, existing_tx

    now = timezone.now()
    tx_id = gateway_payment_id or f"TXN-{uuid.uuid4().hex[:12].upper()}"
    if PaymentTransaction.objects.filter(transaction_id=tx_id).exists():
        tx_id = f"{tx_id[:80]}-{uuid.uuid4().hex[:6].upper()}"

    order.status = PaymentOrder.Status.PAID
    order.paid_amount = order.expected_amount
    order.paid_at = now
    order.save(update_fields=["status", "paid_amount", "paid_at", "updated_at"])

    tx = PaymentTransactionRepository.create_transaction(
        order=order,
        tenant=order.tenant,
        owner=order.owner,
        amount=order.expected_amount,
        joining_request=order.joining_request,
        property_obj=order.property,
        transaction_id=tx_id,
        transaction_type=PaymentTransaction.TransactionType.PAYMENT,
        payment_type=order.payment_type or PaymentTransaction.PaymentType.RENT,
        payment_method=payment_method,
        status=PaymentTransaction.Status.SUCCESS,
        gateway_name=order.gateway_name,
        gateway_order_id=order.cf_order_id or order.order_id,
        gateway_payment_id=gateway_payment_id,
        gateway_status=gateway_status,
        gateway_response=gateway_response or {},
        notes=notes or "Cashfree verified payment",
        paid_at=now,
    )

    if order.joining_request_id:
        req = (
            TenantJoiningRequest.objects.select_for_update()
            .select_related("tenant", "property")
            .filter(id=order.joining_request_id)
            .first()
        )
        if req and req.payment_status != TenantJoiningRequest.PaymentStatus.FULLY_PAID:
            _sync_joining_request_payment_atomic(
                req=req,
                paid_delta=order.expected_amount,
                payment_type=order.payment_type,
                transaction_id=tx.transaction_id,
                payment_method=payment_method,
                now=now,
            )
            order.joining_request = req

    DomainEventOutbox.objects.create(
        event_name="PaymentSucceeded",
        aggregate_type="PaymentOrder",
        aggregate_id=str(order.id),
        payload={
            "orderId": order.order_id,
            "transactionId": tx.transaction_id,
            "tenantId": str(order.tenant_id),
            "ownerId": str(order.owner_id) if order.owner_id else "",
            "amount": float(order.expected_amount),
            "gateway": order.gateway_name,
        },
    )
    mark_live_event_updated()
    keys_to_clear = [tenant_stay_cache_key(order.tenant.user_id)] if getattr(order.tenant, "user_id", None) else []
    if order.owner and getattr(order.owner, "user_id", None):
        keys_to_clear.append(owner_payments_cache_key(order.owner.user_id))
        if getattr(order.owner, "mobile_number", None):
            keys_to_clear.append(owner_payments_cache_key(order.owner.user_id, order.owner.mobile_number))
    invalidate_cache_keys(keys_to_clear)

    return order, tx


def create_cashfree_order_use_case(user: Any, data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Create a normalized PaymentOrder via Cashfree PG v2023-08-01 with exact server-calculated amount.
    """
    tenant = _resolve_tenant(user)

    req_id = data.get("joiningRequestId") or data.get("joining_request_id")
    payment_type = str(data.get("paymentType") or data.get("payment_type") or "Rent").strip()
    currency = str(data.get("currency") or "INR").upper()
    idempotency_key = str(data.get("idempotencyKey") or data.get("idempotency_key") or "").strip() or None
    return_url = str(data.get("returnUrl") or data.get("return_url") or "").strip()
    notes = str(data.get("notes") or data.get("description") or "").strip()

    if idempotency_key:
        existing_order = PaymentOrder.objects.filter(
            idempotency_key=idempotency_key, tenant=tenant
        ).first()
        if existing_order:
            return {
                "orderId": existing_order.order_id,
                "cfOrderId": existing_order.cf_order_id,
                "paymentSessionId": existing_order.payment_session_id,
                "amount": float(existing_order.expected_amount),
                "currency": existing_order.currency,
                "status": existing_order.status,
                "gateway": existing_order.gateway_name,
                "environment": getattr(settings, "CASHFREE_ENV", "sandbox"),
                "transactionId": existing_order.order_id,
            }

    joining_req: Optional[TenantJoiningRequest] = None
    if req_id:
        joining_req = (
            TenantJoiningRequest.objects.select_related("property", "owner")
            .filter(id=req_id)
            .first()
        )
        if not joining_req:
            raise ResourceNotFoundError(message="Joining request not found.")
        if joining_req.tenant_id != tenant.id and joining_req.tenant.mobile_number != tenant.mobile_number:
            raise AuthorizationError(message="You are not authorized to pay for this request.")
        if joining_req.status != TenantJoiningRequest.Status.APPROVED:
            raise ValidationError(message="Payment is enabled only after the owner accepts your joining request.")
        if joining_req.id_proof_status != TenantJoiningRequest.IDProofStatus.APPROVED:
            raise ValidationError(
                message="Payment can only be processed after your ID proof has been verified and approved by the owner."
            )

    expected_amount = _compute_expected_amount(
        joining_req=joining_req,
        payment_type=payment_type,
        requested_amount=data.get("amount") or data.get("paidAmount") or data.get("paid_amount"),
    )

    order_id = f"ORD-{uuid.uuid4().hex[:14].upper()}"
    owner_obj = _resolve_owner_for_request(joining_req)
    prop_obj = joining_req.property if joining_req else None

    with transaction.atomic():
        order = PaymentOrder.objects.create(
            order_id=order_id,
            tenant=tenant,
            owner=owner_obj,
            property=prop_obj,
            joining_request=joining_req,
            payment_type="Full" if payment_type.lower() == "full" else ("Advance" if payment_type.lower() == "advance" else "Rent"),
            expected_amount=expected_amount,
            currency=currency,
            gateway_name="CASHFREE",
            is_bypass=False,
            status=PaymentOrder.Status.CREATED,
            idempotency_key=idempotency_key,
            notes=notes,
        )

    # Live / Sandbox Cashfree PG call outside DB lock, then update order atomically
    cf_client = CashfreeClient()
    cf_resp = cf_client.create_order(
        order_id=order_id,
        amount=expected_amount,
        currency=currency,
        customer_id=str(tenant.id),
        customer_name=getattr(tenant, "full_name", "") or "Rennto Tenant",
        customer_phone=getattr(tenant, "mobile_number", "") or getattr(user, "mobile", ""),
        customer_email=getattr(tenant, "email", "") or "",
        return_url=return_url,
        order_note=notes or f"Rennto {payment_type} payment",
        idempotency_key=idempotency_key,
    )

    with transaction.atomic():
        locked_order = PaymentOrder.objects.select_for_update().get(id=order.id)
        locked_order.cf_order_id = str(cf_resp.get("cf_order_id") or "")
        locked_order.payment_session_id = str(cf_resp.get("payment_session_id") or "")
        locked_order.status = PaymentOrder.Status.PENDING
        locked_order.save(update_fields=["cf_order_id", "payment_session_id", "status", "updated_at"])

    return {
        "orderId": order.order_id,
        "cfOrderId": locked_order.cf_order_id,
        "paymentSessionId": locked_order.payment_session_id,
        "amount": float(locked_order.expected_amount),
        "currency": locked_order.currency,
        "status": locked_order.status,
        "gateway": "CASHFREE",
        "environment": getattr(settings, "CASHFREE_ENV", "sandbox"),
        "transactionId": order.order_id,
    }


def verify_cashfree_order_use_case(user: Any, order_id: str) -> Dict[str, Any]:
    """
    Verify a PaymentOrder with Cashfree in an ACID transaction.
    Uses SELECT ... FOR UPDATE and verifies server-side amount integrity.
    """
    tenant = _resolve_tenant(user)
    clean_order_id = str(order_id or "").strip()
    if not clean_order_id:
        raise ValidationError("orderId is required.")

    with transaction.atomic():
        order = (
            PaymentOrder.objects.select_for_update()
            .select_related("tenant", "owner", "property", "joining_request")
            .filter(order_id=clean_order_id)
            .first()
        )
        if not order:
            raise ResourceNotFoundError("Payment order not found.")
        if order.tenant_id != tenant.id:
            raise AuthorizationError("You are not authorized to verify this order.")

        if order.status == PaymentOrder.Status.PAID:
            tx = (
                PaymentTransaction.objects.filter(order=order, status=PaymentTransaction.Status.SUCCESS)
                .order_by("-created_at")
                .first()
            )
            return {
                "orderId": order.order_id,
                "status": order.status,
                "amount": float(order.paid_amount),
                "currency": order.currency,
                "transactionId": tx.transaction_id if tx else order.order_id,
                "alreadyVerified": True,
                **_build_payment_receipt_payload(order, tx),
            }

    # Fetch live Cashfree order status outside lock, then lock & update atomically
    cf_client = CashfreeClient()
    cf_order = cf_client.get_order(clean_order_id)
    cf_status = str(cf_order.get("order_status") or "").upper()
    cf_amount = Decimal(str(cf_order.get("order_amount") or "0.00")).quantize(Decimal("0.01"))
    cf_payments = cf_client.get_order_payments(clean_order_id)

    successful_cf_payment = next(
        (p for p in cf_payments if str(p.get("payment_status") or "").upper() == "SUCCESS"),
        None,
    )

    with transaction.atomic():
        order = (
            PaymentOrder.objects.select_for_update()
            .select_related("tenant", "owner", "property", "joining_request")
            .filter(order_id=clean_order_id)
            .first()
        )
        if not order:
            raise ResourceNotFoundError("Payment order not found.")
        if order.status == PaymentOrder.Status.PAID:
            tx = (
                PaymentTransaction.objects.filter(order=order, status=PaymentTransaction.Status.SUCCESS)
                .order_by("-created_at")
                .first()
            )
            return {
                "orderId": order.order_id,
                "status": order.status,
                "amount": float(order.paid_amount),
                "currency": order.currency,
                "transactionId": tx.transaction_id if tx else order.order_id,
                "alreadyVerified": True,
                **_build_payment_receipt_payload(order, tx),
            }

        if cf_status == "PAID":
            if cf_amount != order.expected_amount:
                raise ValidationError(
                    f"Amount mismatch: expected ₹{order.expected_amount}, Cashfree reported ₹{cf_amount}."
                )
            cf_pay_id = str(
                (successful_cf_payment or {}).get("cf_payment_id")
                or cf_order.get("cf_order_id")
                or order.order_id
            )
            order, tx = _finalize_order_paid_atomic(
                order,
                gateway_payment_id=cf_pay_id,
                payment_method=PaymentTransaction.PaymentMethod.CASHFREE,
                gateway_status=cf_status,
                gateway_response={"order": cf_order, "payment": successful_cf_payment or {}},
            )
            return {
                "orderId": order.order_id,
                "status": order.status,
                "amount": float(order.paid_amount),
                "currency": order.currency,
                "transactionId": tx.transaction_id,
                "alreadyVerified": False,
                **_build_payment_receipt_payload(order, tx),
            }

        if cf_status in ("EXPIRED", "TERMINATED", "CANCELLED"):
            order.status = PaymentOrder.Status.EXPIRED if cf_status == "EXPIRED" else PaymentOrder.Status.CANCELLED
            order.save(update_fields=["status", "updated_at"])

        return {
            "orderId": order.order_id,
            "status": cf_status or order.status,
            "amount": float(order.expected_amount),
            "currency": order.currency,
            "transactionId": "",
            "alreadyVerified": False,
        }


def process_cashfree_webhook_use_case(raw_body: bytes, headers: Dict[str, Any]) -> Dict[str, Any]:
    """
    Idempotently process Cashfree PG webhooks with HMAC-SHA256 signature verification
    and ACID row locking.
    """
    timestamp = str(headers.get("x-webhook-timestamp") or headers.get("HTTP_X_WEBHOOK_TIMESTAMP") or "")
    signature = str(headers.get("x-webhook-signature") or headers.get("HTTP_X_WEBHOOK_SIGNATURE") or "")

    cf_client = CashfreeClient()
    if not cf_client.verify_webhook_signature(raw_body, timestamp, signature):
        raise AuthorizationError("Invalid Cashfree webhook signature.")

    try:
        payload = json.loads(raw_body.decode("utf-8") or "{}")
    except Exception:
        raise ValidationError("Invalid JSON webhook payload.")

    event_type = str(payload.get("type") or "UNKNOWN").upper()
    data_obj = payload.get("data") or {}
    order_obj = data_obj.get("order") or {}
    payment_obj = data_obj.get("payment") or {}
    order_id = str(order_obj.get("order_id") or "").strip()
    event_id = f"{timestamp or 'no-ts'}:{order_id or 'no-ord'}:{event_type}:{payment_obj.get('cf_payment_id', '')}"

    with transaction.atomic():
        webhook_event, created = PaymentWebhookEvent.objects.get_or_create(
            event_id=event_id[:150],
            defaults={
                "gateway_name": "CASHFREE",
                "event_type": event_type,
                "signature": signature,
                "payload": payload,
                "processed": False,
            },
        )
        if not created and webhook_event.processed:
            return {"received": True, "duplicate": True, "orderId": order_id}

        order = (
            PaymentOrder.objects.select_for_update()
            .filter(order_id=order_id)
            .first()
            if order_id
            else None
        )
        if order:
            webhook_event.order = order

        if order and (event_type == "PAYMENT_SUCCESS_WEBHOOK" or str(payment_obj.get("payment_status") or "").upper() == "SUCCESS"):
            reported_amt = Decimal(str(order_obj.get("order_amount") or payment_obj.get("payment_amount") or "0.00")).quantize(Decimal("0.01"))
            if reported_amt != order.expected_amount:
                webhook_event.processing_error = f"Amount mismatch: expected {order.expected_amount}, got {reported_amt}"
                webhook_event.save(update_fields=["order", "processing_error", "updated_at"])
                raise ValidationError(webhook_event.processing_error)

            _finalize_order_paid_atomic(
                order,
                gateway_payment_id=str(payment_obj.get("cf_payment_id") or order.order_id),
                payment_method=PaymentTransaction.PaymentMethod.CASHFREE,
                gateway_status="SUCCESS",
                gateway_response=payload,
            )
        elif order and event_type in ("PAYMENT_FAILED_WEBHOOK", "PAYMENT_USER_DROPPED_WEBHOOK"):
            if order.status != PaymentOrder.Status.PAID:
                order.status = PaymentOrder.Status.FAILED
                order.save(update_fields=["status", "updated_at"])
                PaymentTransactionRepository.create_transaction(
                    order=order,
                    tenant=order.tenant,
                    owner=order.owner,
                    amount=order.expected_amount,
                    joining_request=order.joining_request,
                    property_obj=order.property,
                    transaction_id=f"FAIL-{uuid.uuid4().hex[:10].upper()}",
                    transaction_type=PaymentTransaction.TransactionType.PAYMENT,
                    payment_type=order.payment_type,
                    payment_method=PaymentTransaction.PaymentMethod.CASHFREE,
                    status=PaymentTransaction.Status.FAILED,
                    gateway_name="CASHFREE",
                    gateway_order_id=order.cf_order_id or order.order_id,
                    gateway_payment_id=str(payment_obj.get("cf_payment_id") or ""),
                    gateway_status=str(payment_obj.get("payment_status") or "FAILED"),
                    gateway_response=payload,
                    notes=str(payment_obj.get("payment_message") or "Cashfree payment failed"),
                )

        webhook_event.processed = True
        webhook_event.processed_at = timezone.now()
        webhook_event.save(update_fields=["order", "processed", "processed_at", "updated_at"])

    return {"received": True, "duplicate": False, "orderId": order_id, "eventType": event_type}


def process_move_in_payment_use_case(
    user: Any,
    request_id: str,
    payment_type: str,
    paid_amount: Any,
    transaction_id: str = "",
    payment_proof_image: str = "",
) -> TenantJoiningRequest:
    """
    Tenant processes move-in payment (Advance, Full, or Cash) after ID proof is approved.
    Accumulates paid_amount atomically and records transaction in PaymentTransaction table.
    """
    tenant = _resolve_tenant(user)

    try:
        amount = Decimal(str(paid_amount)).quantize(Decimal("0.01"))
        if amount <= Decimal("0"):
            raise ValueError()
    except Exception:
        raise ValidationError(message="Payment amount must be greater than 0.")

    clean_type = "Full" if str(payment_type).lower() == "full" else "Advance"
    clean_tx_id = str(transaction_id or "").strip() or f"TXN-{uuid.uuid4().hex[:12].upper()}"
    is_cash = clean_tx_id.upper().startswith("CASH")
    method = PaymentTransaction.PaymentMethod.CASH if is_cash else PaymentTransaction.PaymentMethod.CASHFREE
    now = timezone.now()

    with transaction.atomic():
        req = (
            TenantJoiningRequest.objects.select_for_update()
            .select_related("tenant", "property", "owner")
            .filter(id=request_id)
            .first()
        )
        if not req:
            raise ResourceNotFoundError(message="Joining request not found.")

        if req.tenant_id != tenant.id and req.tenant.mobile_number != tenant.mobile_number:
            raise AuthorizationError(message="You are not authorized to make payment for this request.")

        if req.status != TenantJoiningRequest.Status.APPROVED:
            raise ValidationError(message="Payment is enabled only after the owner accepts your joining request.")

        if req.id_proof_status != TenantJoiningRequest.IDProofStatus.APPROVED:
            raise ValidationError(
                message="Payment can only be processed after your ID proof has been verified and approved by the owner."
            )

        if req.payment_status == TenantJoiningRequest.PaymentStatus.FULLY_PAID:
            raise ValidationError(message="This joining request is already fully paid.")

        monthly_rent = Decimal(str(req.monthly_rent or 0)).quantize(Decimal("0.01"))
        already_paid = Decimal(str(req.paid_amount or 0)).quantize(Decimal("0.01"))
        if monthly_rent > Decimal("0.00") and already_paid + amount > monthly_rent:
            remaining = max(Decimal("0.00"), monthly_rent - already_paid)
            raise ValidationError(message=f"Payment amount cannot exceed remaining balance of ₹{remaining}.")

        owner_obj = _resolve_owner_for_request(req)
        PaymentTransactionRepository.create_transaction(
            tenant=tenant,
            owner=owner_obj,
            amount=amount,
            joining_request=req,
            property_obj=req.property,
            transaction_id=clean_tx_id,
            transaction_type=PaymentTransaction.TransactionType.PAYMENT,
            payment_type=clean_type,
            payment_method=method,
            status=PaymentTransaction.Status.PENDING if is_cash else PaymentTransaction.Status.SUCCESS,
            payment_proof_image=str(payment_proof_image or "").strip(),
            gateway_name="CASH" if is_cash else "CASHFREE",
            paid_at=None if is_cash else now,
        )

        if not is_cash:
            _sync_joining_request_payment_atomic(
                req=req,
                paid_delta=amount,
                payment_type=clean_type,
                transaction_id=clean_tx_id,
                payment_method=method,
                payment_proof_image=str(payment_proof_image or "").strip(),
                now=now,
            )

    return req


def record_refund_transaction_use_case(
    user: Any,
    request_id: str,
    refund_amount: Optional[Any] = None,
    refund_notes: str = "",
) -> PaymentTransaction:
    """
    Owner or Admin issues/records a refund against a rejected or cancelled joining request.
    Records a REFUND transaction in the PaymentTransaction table.
    """
    refund_tx_id = f"REF-{uuid.uuid4().hex[:12].upper()}"
    now = timezone.now()

    with transaction.atomic():
        req = (
            TenantJoiningRequest.objects.select_for_update()
            .select_related("tenant", "property", "owner")
            .filter(id=request_id)
            .first()
        )
        if not req:
            raise ResourceNotFoundError(message="Joining request not found.")

        if req.payment_status == TenantJoiningRequest.PaymentStatus.REFUND_COMPLETED:
            raise ValidationError(message="Refund has already been completed for this joining request.")

        amount = Decimal(str(refund_amount)) if refund_amount is not None else Decimal(str(req.paid_amount or 0))
        if amount <= Decimal("0"):
            raise ValidationError(message="Refund amount must be greater than 0.")
        tx = PaymentTransactionRepository.create_transaction(
            tenant=req.tenant,
            owner=_resolve_owner_for_request(req),
            amount=amount,
            joining_request=req,
            property_obj=req.property,
            transaction_id=refund_tx_id,
            transaction_type=PaymentTransaction.TransactionType.REFUND,
            payment_type=PaymentTransaction.PaymentType.REFUND,
            payment_method=PaymentTransaction.PaymentMethod.CASHFREE,
            status=PaymentTransaction.Status.SUCCESS,
            notes=refund_notes or "Full refund processed for cancelled/rejected joining request.",
            paid_at=now,
        )

        req.payment_status = TenantJoiningRequest.PaymentStatus.REFUND_COMPLETED
        req.save(update_fields=["payment_status", "updated_at"])

    return tx


def get_tenant_payment_history_use_case(user: Any) -> List[Dict[str, Any]]:
    """
    Retrieve durable payment history for the authenticated tenant,
    including payments from vacated / withdrawn stays.
    """
    tenant = TenantRepository.get_by_user(user)
    if not tenant:
        mobile = getattr(user, "mobile", None) or getattr(user, "mobile_number", None) or ""
        tenant = TenantRepository.get_by_mobile(mobile) if mobile else None
    if not tenant:
        return []

    items: List[Dict[str, Any]] = []
    seen_request_ids = set()

    txns = (
        PaymentTransaction.objects.filter(tenant=tenant)
        .select_related("property", "joining_request", "joining_request__property")
        .order_by("-paid_at", "-created_at")
    )
    for tx in txns:
        req = tx.joining_request
        if req:
            seen_request_ids.add(str(req.id))
        prop_name = (
            (tx.property.name if tx.property else "")
            or (req.property.name if req and req.property else "")
            or "Hostel"
        )
        room_no = req.room_number if req else ""
        is_refund = tx.transaction_type == PaymentTransaction.TransactionType.REFUND
        if is_refund:
            title = "Refund Processed"
        elif tx.payment_type == PaymentTransaction.PaymentType.ADVANCE:
            title = "Move-In Advance Payment"
        elif tx.payment_type == PaymentTransaction.PaymentType.RENT:
            title = "Monthly Rent Payment"
        else:
            title = "Move-In Rent Payment"

        dt = tx.paid_at or tx.created_at
        items.append(
            {
                "id": str(tx.id),
                "joiningRequestId": str(req.id) if req else "",
                "transactionId": tx.transaction_id,
                "title": title,
                "propertyName": prop_name,
                "roomNumber": room_no,
                "amount": float(tx.amount or 0),
                "status": "Paid" if tx.status == PaymentTransaction.Status.SUCCESS else tx.status.title(),
                "paymentType": tx.payment_type,
                "paymentMethod": tx.payment_method,
                "gatewayName": tx.gateway_name or "",
                "date": dt.isoformat() if dt else "",
                "receiptNo": f"REC-{str(tx.transaction_id or tx.id).replace('TXN-', '')[:8].upper()}",
                "isVacated": bool(req and req.status == TenantJoiningRequest.Status.WITHDRAWN),
            }
        )

    joining_reqs = (
        TenantJoiningRequest.objects.filter(tenant=tenant)
        .select_related("property")
        .order_by("-paid_at", "-updated_at", "-created_at")
    )
    for req in joining_reqs:
        req_id = str(req.id)
        if req_id in seen_request_ids:
            continue

        paid_amt = float(req.paid_amount or 0)
        rent_amt = float(req.monthly_rent or 0)
        prop_name = req.property.name if req.property else "Hostel"
        room_no = req.room_number or ""
        has_allotted_stay = bool(req.room_number or req.bed_number)
        is_vacated = req.status == TenantJoiningRequest.Status.WITHDRAWN

        if paid_amt > 0 or (
            req.payment_status
            and req.payment_status != TenantJoiningRequest.PaymentStatus.PENDING
        ):
            dt = req.paid_at or req.updated_at or req.created_at
            items.append(
                {
                    "id": req_id,
                    "joiningRequestId": req_id,
                    "transactionId": req.payment_transaction_id or "",
                    "title": (
                        "Move-In Advance Payment"
                        if req.payment_type == "Advance"
                        else "Move-In Rent Payment"
                    ),
                    "propertyName": prop_name,
                    "roomNumber": room_no,
                    "amount": paid_amt,
                    "status": "Paid",
                    "paymentType": req.payment_type or "Full",
                    "paymentMethod": getattr(req, "payment_method", None) or "Cashfree",
                    "date": dt.isoformat() if dt else "",
                    "receiptNo": f"REC-{req_id[:8].upper()}",
                    "isVacated": is_vacated,
                }
            )
        elif (
            req.status == TenantJoiningRequest.Status.APPROVED
            or (is_vacated and has_allotted_stay)
        ) and rent_amt > 0:
            dt = req.updated_at or req.created_at
            items.append(
                {
                    "id": f"due-{req_id}",
                    "joiningRequestId": req_id,
                    "transactionId": "",
                    "title": "Monthly Rent Record" if is_vacated else "Monthly Rent Due",
                    "propertyName": prop_name,
                    "roomNumber": room_no,
                    "amount": rent_amt,
                    "status": "Pending",
                    "paymentType": "Rent",
                    "paymentMethod": "Past Stay" if is_vacated else "Awaiting Payment",
                    "date": dt.isoformat() if dt else "",
                    "receiptNo": f"INV-{req_id[:8].upper()}",
                    "isVacated": is_vacated,
                }
            )

    return items


__all__ = [
    "create_cashfree_order_use_case",
    "get_tenant_payment_history_use_case",
    "process_cashfree_webhook_use_case",
    "process_move_in_payment_use_case",
    "record_refund_transaction_use_case",
    "verify_cashfree_order_use_case",
]
