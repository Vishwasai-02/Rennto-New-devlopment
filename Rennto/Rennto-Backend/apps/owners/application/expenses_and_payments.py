"""Application use cases for Owner expenses, payments compatibility, notifications, and invoices."""
from __future__ import annotations

from decimal import Decimal
import uuid
from typing import Any, Dict, List

from django.db import transaction
from django.db.models import Q
from django.utils import timezone

from apps.core.models import DomainEventOutbox
from apps.owners.models import Owner, OwnerExpense
from apps.payments.models import PaymentTransaction
from apps.properties.models import Property
from apps.tenants.models import Tenant, TenantJoiningRequest
from shared.exceptions import AuthorizationError, ResourceNotFoundError, ValidationError
from shared.utils import normalize_mobile


def _resolve_authenticated_owner(user: Any, phone: str = "") -> Owner:
    """Resolve the Owner for the authenticated user and verify phone scope if supplied."""
    owner = Owner.objects.filter(user=user, is_deleted=False).first()
    if not owner and getattr(user, "mobile", None):
        owner = Owner.objects.filter(mobile_number=normalize_mobile(user.mobile), is_deleted=False).first()
    if not owner:
        raise AuthorizationError("Owner profile not found.")

    if phone:
        req_digits = "".join(filter(str.isdigit, str(phone)))[-10:]
        own_digits = "".join(filter(str.isdigit, str(owner.mobile_number)))[-10:]
        if req_digits and own_digits and req_digits != own_digits:
            raise AuthorizationError("You do not have permission to access another owner's records.")
    return owner


def _owner_properties_q(owner: Owner) -> Q:
    digits = "".join(filter(str.isdigit, str(owner.mobile_number or "")))[-10:]
    q = Q(owner=owner) | Q(owner__mobile_number=owner.mobile_number)
    if digits:
        q |= Q(owner__mobile_number__endswith=digits)
    return q


def _serialize_expense(exp: OwnerExpense) -> Dict[str, Any]:
    return {
        "id": str(exp.id),
        "owner_id": str(exp.owner_id),
        "category": exp.category,
        "amount": float(exp.amount),
        "date": exp.expense_date,
        "description": exp.description,
        "created_at": exp.created_at.isoformat() if exp.created_at else None,
        "updated_at": exp.updated_at.isoformat() if exp.updated_at else None,
    }


def list_owner_expenses_use_case(user: Any, phone: str = "") -> List[Dict[str, Any]]:
    owner = _resolve_authenticated_owner(user, phone)
    expenses = OwnerExpense.objects.filter(owner=owner).order_by("-created_at")
    return [_serialize_expense(e) for e in expenses]


def create_owner_expense_use_case(user: Any, data: Dict[str, Any]) -> Dict[str, Any]:
    owner = _resolve_authenticated_owner(user)
    category = str(data.get("category") or "").strip()
    if not category:
        raise ValidationError("Expense category is required.")

    try:
        amount = Decimal(str(data.get("amount")))
    except Exception:
        raise ValidationError("Valid expense amount is required.")
    if amount <= 0:
        raise ValidationError("Expense amount must be greater than zero.")

    expense_date = str(data.get("date") or data.get("expense_date") or "").strip()
    if not expense_date:
        expense_date = timezone.localdate().isoformat()

    description = str(data.get("description") or "").strip()
    exp = OwnerExpense.objects.create(
        owner=owner,
        category=category,
        amount=amount,
        expense_date=expense_date,
        description=description,
    )
    return _serialize_expense(exp)


def update_owner_expense_use_case(user: Any, expense_id: str, data: Dict[str, Any]) -> Dict[str, Any]:
    owner = _resolve_authenticated_owner(user)
    exp = OwnerExpense.objects.filter(id=expense_id, owner=owner).first()
    if not exp:
        raise ResourceNotFoundError("Expense record not found.")

    update_fields = ["updated_at"]
    if data.get("category") is not None:
        cat = str(data["category"]).strip()
        if not cat:
            raise ValidationError("Expense category cannot be empty.")
        exp.category = cat
        update_fields.append("category")

    if data.get("amount") is not None:
        try:
            amt = Decimal(str(data["amount"]))
        except Exception:
            raise ValidationError("Valid expense amount is required.")
        if amt <= 0:
            raise ValidationError("Expense amount must be greater than zero.")
        exp.amount = amt
        update_fields.append("amount")

    if data.get("date") is not None or data.get("expense_date") is not None:
        exp.expense_date = str(data.get("date") or data.get("expense_date") or "").strip()
        update_fields.append("expense_date")

    if data.get("description") is not None:
        exp.description = str(data["description"]).strip()
        update_fields.append("description")

    exp.save(update_fields=update_fields)
    return _serialize_expense(exp)


def list_owner_payments_use_case(
    user: Any,
    phone: str = "",
    property_id: str = "",
    property_code: str = "",
) -> List[Dict[str, Any]]:
    owner = _resolve_authenticated_owner(user, phone)
    props = Property.objects.filter(_owner_properties_q(owner))
    prop_id_clean = str(property_id or "").strip()
    prop_code_clean = str(property_code or "").strip()
    if prop_code_clean:
        props = props.filter(property_code=prop_code_clean)
    elif prop_id_clean:
        if prop_id_clean.startswith("PRP-"):
            props = props.filter(property_code=prop_id_clean)
        else:
            try:
                props = props.filter(id=uuid.UUID(prop_id_clean))
            except (ValueError, TypeError, AttributeError):
                props = props.filter(property_code=prop_id_clean)
    prop_ids = list(props.values_list("id", flat=True))
    is_prop_scoped = bool(prop_code_clean or prop_id_clean)
    if is_prop_scoped and not prop_ids:
        return []

    tx_filter = Q(property_id__in=prop_ids) if is_prop_scoped else (Q(property_id__in=prop_ids) | Q(joining_request__owner=owner))
    txns = (
        PaymentTransaction.objects.filter(tx_filter)
        .select_related("tenant", "property", "joining_request", "joining_request__property")
        .order_by("-paid_at", "-created_at")
    )

    items: List[Dict[str, Any]] = []
    seen_refs = set()
    for tx in txns:
        req = tx.joining_request
        prop = tx.property or (req.property if req else None)
        t = tx.tenant
        seen_refs.add(tx.transaction_id)
        dt = tx.paid_at or tx.created_at
        items.append({
            "id": str(tx.id),
            "txn_ref": tx.transaction_id,
            "tenant_name": (t.full_name if t else "") or "Tenant",
            "tenant_phone": (t.mobile_number if t else "") or "",
            "property_id": str(prop.id) if prop else "",
            "property_code": prop.property_code if prop else "",
            "property_name": (prop.name if prop else "") or "Property",
            "room_number": (req.room_number if req else "") or (t.current_room if t else "") or "",
            "amount": float(tx.amount),
            "total_rent": float(req.monthly_rent) if req and req.monthly_rent else float(tx.amount),
            "status": tx.status,
            "transaction_type": tx.transaction_type,
            "payment_method": tx.payment_method or "CASHFREE",
            "payment_type": tx.payment_type,
            "gateway_name": tx.gateway_name or "",
            "payment_screenshot": tx.payment_proof_image or (req.payment_proof_image if req else "") or "",
            "description": tx.notes or "",
            "created_at": dt.isoformat() if dt else None,
        })

    # Include paid/pending-verification joining requests that don't have a PaymentTransaction row yet
    req_filter = Q(property_id__in=prop_ids) if is_prop_scoped else (Q(property_id__in=prop_ids) | Q(owner=owner))
    reqs = (
        TenantJoiningRequest.objects.filter(req_filter)
        .exclude(payment_status=TenantJoiningRequest.PaymentStatus.PENDING)
        .select_related("tenant", "property")
        .order_by("-paid_at", "-updated_at")
    )
    for req in reqs:
        ref = req.payment_transaction_id or f"REQ-{str(req.id)[:8].upper()}"
        if ref in seen_refs:
            continue
        t = req.tenant
        dt = req.paid_at or req.updated_at or req.created_at
        items.append({
            "id": str(req.id),
            "txn_ref": ref,
            "tenant_name": (t.full_name if t else "") or "Tenant",
            "tenant_phone": (t.mobile_number if t else "") or "",
            "property_name": (req.property.name if req.property else "") or "Property",
            "room_number": req.room_number or (t.current_room if t else "") or "",
            "amount": float(req.paid_amount or 0),
            "total_rent": float(req.monthly_rent or req.paid_amount or 0),
            "status": "SUCCESS" if req.payment_status in ("Fully Paid", "Advance Paid") else req.payment_status,
            "transaction_type": "PAYMENT",
            "payment_method": getattr(req, "payment_method", None) or "CASHFREE",
            "payment_type": req.payment_type or "Full",
            "payment_screenshot": req.payment_proof_image or "",
            "description": "",
            "created_at": dt.isoformat() if dt else None,
        })

    return items


def update_owner_payment_use_case(user: Any, data: Dict[str, Any]) -> Dict[str, Any]:
    owner = _resolve_authenticated_owner(user)
    txn_ref = str(data.get("txn_ref") or data.get("transactionId") or "").strip()
    if not txn_ref:
        raise ValidationError("txn_ref is required.")

    raw_status = str(data.get("status") or "").strip().upper()
    status_map = {
        "SUCCESS": PaymentTransaction.Status.SUCCESS,
        "PAID": PaymentTransaction.Status.SUCCESS,
        "FAILED": PaymentTransaction.Status.FAILED,
        "REJECTED": PaymentTransaction.Status.FAILED,
        "PENDING": PaymentTransaction.Status.PENDING,
    }
    if raw_status not in status_map:
        raise ValidationError("Invalid payment status.")
    target_status = status_map[raw_status]

    prop_ids = list(Property.objects.filter(_owner_properties_q(owner)).values_list("id", flat=True))

    with transaction.atomic():
        tx = (
            PaymentTransaction.objects.select_for_update()
            .filter(
                Q(transaction_id=txn_ref) & (Q(property_id__in=prop_ids) | Q(joining_request__owner=owner))
            )
            .first()
        )
        if not tx:
            raise ResourceNotFoundError("Payment transaction not found.")

        tx.status = target_status
        note_parts = [tx.notes] if tx.notes else []
        if data.get("rejection_reason"):
            note_parts.append(f"Rejected: {str(data['rejection_reason']).strip()}")
        if data.get("remaining_balance") is not None:
            note_parts.append(f"Remaining balance: {data['remaining_balance']}")
        if data.get("next_due_date"):
            note_parts.append(f"Next due: {data['next_due_date']}")
        tx.notes = " | ".join(note_parts)
        if target_status == PaymentTransaction.Status.SUCCESS and not tx.paid_at:
            tx.paid_at = timezone.now()
        tx.save(update_fields=["status", "notes", "paid_at", "updated_at"])

        if tx.joining_request and target_status == PaymentTransaction.Status.FAILED:
            req = tx.joining_request
            req.payment_status = TenantJoiningRequest.PaymentStatus.PENDING
            req.save(update_fields=["payment_status", "updated_at"])

    return {
        "txn_ref": tx.transaction_id,
        "status": tx.status,
        "updated": True,
    }


def send_tenant_notification_use_case(user: Any, data: Dict[str, Any]) -> Dict[str, Any]:
    owner = _resolve_authenticated_owner(user)
    tenant_phone = str(data.get("tenantPhone") or data.get("tenant_phone") or "").strip()
    title = str(data.get("title") or "Message from Owner").strip()
    message = str(data.get("message") or "").strip()

    if not tenant_phone or not message:
        raise ValidationError("tenantPhone and message are required.")

    digits = "".join(filter(str.isdigit, tenant_phone))[-10:]
    tenant = (
        Tenant.objects.filter(mobile_number__endswith=digits, is_deleted=False).first()
        if digits
        else None
    )
    if not tenant:
        raise ResourceNotFoundError("Tenant not found.")

    prop_ids = list(Property.objects.filter(_owner_properties_q(owner)).values_list("id", flat=True))
    has_relationship = TenantJoiningRequest.objects.filter(
        tenant=tenant,
    ).filter(Q(property_id__in=prop_ids) | Q(owner=owner)).exists()
    if not has_relationship:
        raise AuthorizationError("You can only notify tenants associated with your properties.")

    DomainEventOutbox.objects.create(
        event_name="TenantNotificationRequested",
        aggregate_type="Tenant",
        aggregate_id=str(tenant.id),
        payload={
            "ownerId": str(owner.id),
            "tenantId": str(tenant.id),
            "tenantPhone": tenant.mobile_number,
            "title": title,
            "message": message,
        },
    )
    return {
        "sent": True,
        "tenantPhone": tenant.mobile_number,
        "title": title,
        "message": message,
    }


def list_rent_invoices_use_case(user: Any) -> List[Dict[str, Any]]:
    tenant = Tenant.objects.filter(user=user, is_deleted=False).first()
    if tenant:
        txns = (
            PaymentTransaction.objects.filter(tenant=tenant)
            .select_related("property", "joining_request", "joining_request__property")
            .order_by("-paid_at", "-created_at")
        )
    else:
        owner = _resolve_authenticated_owner(user)
        prop_ids = list(Property.objects.filter(_owner_properties_q(owner)).values_list("id", flat=True))
        txns = (
            PaymentTransaction.objects.filter(Q(property_id__in=prop_ids) | Q(joining_request__owner=owner))
            .select_related("property", "joining_request", "joining_request__property", "tenant")
            .order_by("-paid_at", "-created_at")
        )

    invoices: List[Dict[str, Any]] = []
    for tx in txns:
        req = tx.joining_request
        prop = tx.property or (req.property if req else None)
        dt = tx.paid_at or tx.created_at
        invoices.append({
            "id": str(tx.id),
            "invoiceNo": f"INV-{str(tx.id)[:8].upper()}",
            "transactionId": tx.transaction_id,
            "propertyName": (prop.name if prop else "") or "Hostel",
            "amount": float(tx.amount),
            "currency": tx.currency,
            "paymentType": tx.payment_type,
            "status": tx.status,
            "issuedAt": dt.isoformat() if dt else None,
        })
    return invoices


def create_payment_order_use_case(user: Any, data: Dict[str, Any]) -> Dict[str, Any]:
    from apps.payments.application.use_cases import create_cashfree_order_use_case
    return create_cashfree_order_use_case(user, data)
