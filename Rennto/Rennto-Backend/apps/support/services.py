"""Database-driven support navigation engine and ticket persistence services."""
from __future__ import annotations

import re
from typing import Any, Dict, List, Optional

from django.conf import settings
from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.support.catalog import OWNER_CATEGORIES, TENANT_CATEGORIES
from apps.support.models import (
    SupportAnswer,
    SupportCategory,
    SupportQuestion,
    SupportSettings,
    SupportTicket,
)


def ensure_support_catalog_seeded() -> None:
    """Populate database catalog tables if empty so admin-managed records drive all responses."""
    if not SupportSettings.objects.filter(key="default").exists():
        SupportSettings.objects.create(
            key="default",
            support_phone="",
            welcome_message="Hi! 👋 Welcome to Rennto Support.\n\nHow can I help you today?",
            is_active=True,
        )

    if SupportCategory.objects.exists():
        return

    with transaction.atomic():
        for user_type, cat_list in (("tenant", TENANT_CATEGORIES), ("owner", OWNER_CATEGORIES)):
            for c_idx, cat in enumerate(cat_list, start=1):
                cat_obj, _ = SupportCategory.objects.get_or_create(
                    id=cat["id"],
                    defaults={
                        "user_type": user_type,
                        "title": cat["label"]["en"],
                        "icon": cat.get("icon", "help-circle"),
                        "display_order": c_idx,
                        "is_active": True,
                    },
                )
                for q_idx, q in enumerate(cat["questions"], start=1):
                    q_obj, _ = SupportQuestion.objects.get_or_create(
                        id=q["id"],
                        defaults={
                            "user_type": user_type,
                            "category": cat_obj,
                            "title": q["label"]["en"],
                            "display_order": q_idx,
                            "is_active": True,
                            "is_emergency": bool(q.get("is_emergency")),
                            "applicable_fields": q.get("applicable_fields", []),
                            "sub_options": [
                                {"id": s["id"], "label": s["label"]["en"]}
                                for s in q.get("sub_options", [])
                            ],
                        },
                    )
                    SupportAnswer.objects.get_or_create(
                        question=q_obj,
                        defaults={
                            "answer_text": q["answer"]["en"],
                            "is_active": True,
                        },
                    )


def get_configured_support_phone() -> Optional[str]:
    """
    Retrieve the official support phone number from SupportSettings or Django settings.
    Never invents or generates a phone number.
    """
    ensure_support_catalog_seeded()
    db_settings = SupportSettings.objects.filter(key="default", is_active=True).first()
    db_phone = str(getattr(db_settings, "support_phone", "") or "").strip()
    env_phone = str(getattr(settings, "RENNTO_SUPPORT_PHONE", "") or "").strip()
    raw = db_phone or env_phone
    if not raw:
        return None
    cleaned = re.sub(r"[^\d+]", "", raw)
    return cleaned if len(cleaned) >= 7 else None


def get_welcome_message() -> str:
    ensure_support_catalog_seeded()
    db_settings = SupportSettings.objects.filter(key="default", is_active=True).first()
    msg = str(getattr(db_settings, "welcome_message", "") or "").strip()
    return msg or "Hi! 👋 Welcome to Rennto Support.\n\nHow can I help you today?"


def get_full_catalog_payload() -> Dict[str, Any]:
    """Return all active categories, questions, and predefined answers grouped by user type."""
    ensure_support_catalog_seeded()
    categories = (
        SupportCategory.objects.filter(is_active=True)
        .prefetch_related("questions__answer_entry")
        .order_by("user_type", "display_order", "title")
    )
    grouped: Dict[str, List[Dict[str, Any]]] = {"tenant": [], "owner": []}
    for cat in categories:
        q_items: List[Dict[str, Any]] = []
        for q in cat.questions.filter(is_active=True).order_by("display_order", "title"):
            answer_entry = getattr(q, "answer_entry", None)
            if not answer_entry or not answer_entry.is_active:
                continue
            q_items.append(
                {
                    "id": q.id,
                    "user_type": q.user_type,
                    "category_id": cat.id,
                    "title": q.title,
                    "answer": answer_entry.answer_text,
                    "display_order": q.display_order,
                    "is_active": q.is_active,
                    "is_emergency": q.is_emergency,
                    "applicable_fields": q.applicable_fields or [],
                    "sub_options": q.sub_options or [],
                }
            )
        grouped.setdefault(cat.user_type, []).append(
            {
                "id": cat.id,
                "user_type": cat.user_type,
                "title": cat.title,
                "icon": cat.icon,
                "display_order": cat.display_order,
                "is_active": cat.is_active,
                "questions": q_items,
            }
        )
    return grouped


def build_support_screen(
    *,
    action: str = "init",
    language: str = "en",
    user_type: Optional[str] = None,
    category_id: Optional[str] = None,
    question_id: Optional[str] = None,
) -> Dict[str, Any]:
    """
    Database-driven deterministic state machine returning structured JSON for the
    option-based Rennto Support Chat UI.
    """
    ensure_support_catalog_seeded()
    clean_action = str(action or "init").strip().lower()
    clean_user_type = str(user_type or "").strip().lower()
    if clean_user_type not in ("tenant", "owner"):
        clean_user_type = ""

    if clean_action in ("init", "reset", "return_help_center", "home") or not clean_user_type:
        return {
            "screen": "user_type_selection",
            "title": "Rennto Support",
            "message": get_welcome_message(),
            "description": "Please choose an option to continue.",
            "options": [
                {
                    "id": "tenant",
                    "label": "Tenant Support",
                    "icon": "person",
                    "action": "select_user_type",
                },
                {
                    "id": "owner",
                    "label": "Property Owner Support",
                    "icon": "business",
                    "action": "select_user_type",
                },
            ],
        }

    if clean_action in ("select_user_type", "back_to_categories") or not category_id:
        categories = SupportCategory.objects.filter(
            user_type=clean_user_type, is_active=True
        ).order_by("display_order", "title")
        assistant_msg = (
            "Welcome! I can help you with your rental-related questions. Please select a category."
            if clean_user_type == "tenant"
            else "Welcome! I can help you manage your property and owner account. Please select a category."
        )
        return {
            "screen": "category_selection",
            "user_type": clean_user_type,
            "title": "Tenant Support" if clean_user_type == "tenant" else "Property Owner Support",
            "message": assistant_msg,
            "options": [
                {
                    "id": cat.id,
                    "label": cat.title,
                    "icon": cat.icon,
                    "action": "select_category",
                }
                for cat in categories
            ],
            "back_option": {
                "id": "back",
                "label": "Back",
                "action": "init",
            },
        }

    category = SupportCategory.objects.filter(
        id=str(category_id), user_type=clean_user_type, is_active=True
    ).first()
    if not category:
        raise ValidationError({"categoryId": "Invalid support category for the selected user type."})

    if clean_action in ("select_category", "back_to_questions") or not question_id:
        questions = SupportQuestion.objects.filter(
            category=category, user_type=clean_user_type, is_active=True
        ).order_by("display_order", "title")
        return {
            "screen": "question_selection",
            "user_type": clean_user_type,
            "category_id": category.id,
            "category_label": category.title,
            "title": category.title,
            "message": f"Here are common questions under {category.title}. Please select one:",
            "options": [
                {
                    "id": q.id,
                    "label": q.title,
                    "action": "select_question",
                }
                for q in questions
            ],
            "back_option": {
                "id": "back_to_categories",
                "label": "Back to Categories",
                "action": "back_to_categories",
            },
        }

    question = (
        SupportQuestion.objects.select_related("answer_entry")
        .filter(id=str(question_id), category=category, user_type=clean_user_type, is_active=True)
        .first()
    )
    if not question:
        raise ValidationError({"questionId": "Invalid support question for the selected category."})

    answer_entry = getattr(question, "answer_entry", None)
    answer_text = answer_entry.answer_text if (answer_entry and answer_entry.is_active) else ""

    if clean_action == "resolve_issue":
        return {
            "screen": "resolved",
            "user_type": clean_user_type,
            "category_id": category.id,
            "question_id": question.id,
            "title": "Issue Resolved",
            "message": "Great! 😊 We're happy we could help you.",
            "options": [
                {
                    "id": "return_help_center",
                    "label": "Return to Help Center",
                    "action": "return_help_center",
                },
                {
                    "id": "end_support",
                    "label": "End Support",
                    "action": "end_support",
                },
            ],
        }

    if clean_action == "escalate_issue":
        return {
            "screen": "contact_support",
            "user_type": clean_user_type,
            "category_id": category.id,
            "category_label": category.title,
            "question_id": question.id,
            "question": question.title,
            "title": "Contact Rennto Support",
            "message": "No problem! Our support team is ready to assist you.",
            "options": [
                {
                    "id": "call_support",
                    "label": "Call Support",
                    "icon": "call",
                    "action": "call_support",
                },
                {
                    "id": "create_ticket",
                    "label": "Submit Support Ticket",
                    "icon": "document-text",
                    "action": "create_ticket",
                },
                {
                    "id": "back_to_previous",
                    "label": "Back to Previous Options",
                    "action": "select_question",
                },
            ],
            "back_option": {
                "id": "back_to_previous",
                "label": "Back to Previous Options",
                "action": "select_question",
            },
        }

    if clean_action == "call_support":
        support_phone = get_configured_support_phone()
        phone_available = bool(support_phone)
        options: List[Dict[str, Any]] = []
        if phone_available:
            options.append(
                {
                    "id": "dial_support",
                    "label": "Call Now",
                    "icon": "call",
                    "action": "dial_phone",
                    "tel_uri": f"tel:{support_phone}",
                }
            )
            message = f"You can connect directly with our support team.\n\nSupport Number: {support_phone}"
        else:
            options.append(
                {
                    "id": "create_ticket",
                    "label": "Submit Support Ticket",
                    "icon": "document-text",
                    "action": "create_ticket",
                }
            )
            message = "Phone support is currently unavailable. Please submit a support ticket and our team will assist you."
        options.append(
            {
                "id": "return_help_center",
                "label": "Back to Help Center",
                "action": "return_help_center",
            }
        )
        return {
            "screen": "call_support",
            "user_type": clean_user_type,
            "category_id": category.id,
            "question_id": question.id,
            "title": "Call Support",
            "message": message,
            "support_phone": support_phone,
            "phone_available": phone_available,
            "tel_uri": f"tel:{support_phone}" if phone_available else None,
            "options": options,
            "back_option": {
                "id": "back_to_contact",
                "label": "Back to Previous Options",
                "action": "escalate_issue",
            },
        }

    if clean_action == "create_ticket":
        return {
            "screen": "ticket_form",
            "user_type": clean_user_type,
            "category_id": category.id,
            "category_label": category.title,
            "question_id": question.id,
            "question": question.title,
            "title": "Submit Support Ticket",
            "message": "Please choose the option that best describes your issue to submit a support ticket.",
            "applicable_fields": question.applicable_fields or [],
            "sub_options": question.sub_options or [],
            "is_emergency": bool(question.is_emergency),
            "back_option": {
                "id": "back_to_contact",
                "label": "Back to Previous Options",
                "action": "escalate_issue",
            },
        }

    emergency_note = (
        "EMERGENCY SAFETY NOTICE: If you are in immediate physical danger or facing an urgent emergency, please call local emergency services immediately (Police: 100, Ambulance: 108, National Emergency: 112)."
        if question.is_emergency
        else None
    )

    return {
        "screen": "solution",
        "user_type": clean_user_type,
        "category_id": category.id,
        "category_label": category.title,
        "question_id": question.id,
        "question": question.title,
        "answer": answer_text,
        "message": answer_text,
        "helpful_prompt": "Did this resolve your issue?",
        "is_emergency": bool(question.is_emergency),
        "emergency_notice": emergency_note,
        "options": [
            {
                "id": "resolved",
                "label": "Yes, my issue is resolved.",
                "action": "resolve_issue",
            },
            {
                "id": "not_resolved",
                "label": "No, I need more help.",
                "action": "escalate_issue",
            },
            {
                "id": "back_to_questions",
                "label": "Back to Questions",
                "action": "back_to_questions",
            },
        ],
        "back_option": {
            "id": "back_to_questions",
            "label": "Back to Questions",
            "action": "back_to_questions",
        },
    }


def get_authenticated_support_context(user: Any, requested_user_type: Optional[str] = None) -> Dict[str, Any]:
    """
    Return strictly user-scoped profile, properties, bookings, and payment references
    for pre-filling structured support tickets. Never exposes another user's private records.
    """
    if not user or not getattr(user, "is_authenticated", False):
        return {
            "authenticated": False,
            "user_id": "",
            "contact_name": "",
            "contact_phone": "",
            "properties": [],
            "bookings": [],
            "transactions": [],
        }

    role = str(requested_user_type or getattr(user, "role", "")).strip().lower()
    if role not in ("tenant", "owner"):
        role = "owner" if str(getattr(user, "role", "")).upper() == "OWNER" else "tenant"

    user_id = str(getattr(user, "id", "") or "")
    contact_name = ""
    contact_phone = str(getattr(user, "mobile", "") or "")
    properties: List[Dict[str, str]] = []
    bookings: List[Dict[str, str]] = []
    transactions: List[Dict[str, str]] = []

    if role == "owner":
        from apps.owners.repositories import OwnerRepository
        from apps.payments.models import PaymentOrder
        from apps.properties.models import Property
        from apps.tenants.models import TenantJoiningRequest

        owner = OwnerRepository.get_by_user(user)
        if owner:
            user_id = owner.id
            contact_name = owner.full_name or ""
            contact_phone = owner.mobile_number or contact_phone

            owner_props = Property.objects.filter(owner=owner).order_by("-created_at")[:20]
            properties = [
                {"id": prop.property_code, "label": f"{prop.name} ({prop.property_code})"}
                for prop in owner_props
            ]

            owner_bookings = (
                TenantJoiningRequest.objects.filter(owner=owner)
                .select_related("property")
                .order_by("-created_at")[:15]
            )
            bookings = [
                {
                    "id": str(req.id),
                    "label": f"{req.property.name if req.property else 'Property'} • {req.status} ({req.check_in_date})",
                }
                for req in owner_bookings
            ]

            owner_orders = PaymentOrder.objects.filter(owner=owner).order_by("-created_at")[:15]
            transactions = [
                {
                    "id": order.order_id,
                    "label": f"{order.order_id} • ₹{order.expected_amount} ({order.status})",
                }
                for order in owner_orders
            ]
    else:
        from apps.payments.models import PaymentOrder
        from apps.tenants.models import TenantJoiningRequest
        from apps.tenants.repositories import TenantRepository

        tenant = TenantRepository.get_by_user(user)
        if tenant:
            user_id = tenant.id
            contact_name = tenant.full_name or ""
            contact_phone = tenant.mobile_number or contact_phone

            tenant_bookings = (
                TenantJoiningRequest.objects.filter(tenant=tenant)
                .select_related("property")
                .order_by("-created_at")[:15]
            )
            seen_prop_codes = set()
            for req in tenant_bookings:
                bookings.append(
                    {
                        "id": str(req.id),
                        "label": f"{req.property.name if req.property else 'Property'} • {req.status} ({req.check_in_date})",
                    }
                )
                if req.property and req.property.property_code not in seen_prop_codes:
                    seen_prop_codes.add(req.property.property_code)
                    properties.append(
                        {
                            "id": req.property.property_code,
                            "label": f"{req.property.name} ({req.property.property_code})",
                        }
                    )

            tenant_orders = PaymentOrder.objects.filter(tenant=tenant).order_by("-created_at")[:15]
            transactions = [
                {
                    "id": order.order_id,
                    "label": f"{order.order_id} • ₹{order.expected_amount} ({order.status})",
                }
                for order in tenant_orders
            ]

    return {
        "authenticated": True,
        "user_type": role,
        "user_id": user_id,
        "contact_name": contact_name,
        "contact_phone": contact_phone,
        "properties": properties,
        "bookings": bookings,
        "transactions": transactions,
    }


@transaction.atomic
def create_support_ticket(*, user: Any, validated_data: Dict[str, Any]) -> SupportTicket:
    """Validate against DB catalog and persist a SupportTicket."""
    ensure_support_catalog_seeded()
    user_type = validated_data["user_type"]
    category_id = validated_data["category_id"]
    issue_id = validated_data["issue_id"]

    category = SupportCategory.objects.filter(
        id=category_id, user_type=user_type, is_active=True
    ).first()
    if not category:
        raise ValidationError({"categoryId": "Selected category does not belong to the chosen user type."})

    question = SupportQuestion.objects.filter(
        id=issue_id, category=category, user_type=user_type, is_active=True
    ).first()
    if not question:
        raise ValidationError({"issueId": "Selected issue does not belong to the chosen category."})

    issue_option_id = str(validated_data.get("issue_option_id") or "").strip()
    issue_description = str(validated_data.get("issue_description") or "").strip()

    if issue_option_id:
        for opt in question.sub_options or []:
            if opt.get("id") == issue_option_id:
                issue_description = str(opt.get("label") or issue_description)
                break

    if not issue_description:
        issue_description = question.title

    auth_user = user if (user and getattr(user, "is_authenticated", False)) else None
    user_id_ref = str(validated_data.get("user_id") or "").strip()
    contact_name = str(validated_data.get("contact_name") or "").strip()
    contact_phone = str(validated_data.get("contact_phone") or "").strip()

    if auth_user:
        ctx = get_authenticated_support_context(auth_user, user_type)
        user_id_ref = user_id_ref or ctx.get("user_id", "") or str(auth_user.id)
        contact_name = contact_name or ctx.get("contact_name", "")
        contact_phone = contact_phone or ctx.get("contact_phone", "") or str(getattr(auth_user, "mobile", "") or "")

    if not contact_phone and not validated_data.get("contact_email"):
        raise ValidationError({"contactPhone": "Authenticated contact phone is required to submit a ticket."})

    if question.is_emergency:
        priority = SupportTicket.Priority.URGENT
    elif category_id in ("complaints_safety", "rent_payments", "payments_earnings"):
        priority = SupportTicket.Priority.HIGH
    else:
        priority = SupportTicket.Priority.NORMAL

    ticket = SupportTicket.objects.create(
        user=auth_user,
        user_type=user_type,
        user_id_ref=user_id_ref,
        category_id=category.id,
        category_label=category.title,
        issue_id=question.id,
        issue_label=question.title,
        property_id=str(validated_data.get("property_id") or "").strip(),
        booking_id=str(validated_data.get("booking_id") or "").strip(),
        transaction_reference=str(validated_data.get("transaction_reference") or "").strip(),
        contact_name=contact_name,
        contact_phone=contact_phone,
        contact_email=str(validated_data.get("contact_email") or "").strip(),
        issue_option_id=issue_option_id,
        issue_description=issue_description,
        language="en",
        status=SupportTicket.Status.OPEN,
        priority=priority,
        metadata={
            "applicableFields": question.applicable_fields or [],
            "isEmergency": bool(question.is_emergency),
        },
    )
    return ticket

