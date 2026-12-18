"""Tests for database-backed Rennto Support chat flow, catalog, phone config, and tickets."""
from __future__ import annotations

from django.test import override_settings
from rest_framework import status
from rest_framework.test import APITestCase

from apps.identity.models import User
from apps.owners.models import Owner
from apps.support.models import (
    SupportAnswer,
    SupportCategory,
    SupportQuestion,
    SupportSettings,
    SupportTicket,
)
from apps.tenants.models import Tenant


class SupportChatAgentApiTests(APITestCase):
    """Verify DB-driven categories, questions, answers, phone settings, and ticket isolation."""

    def setUp(self) -> None:
        self.tenant_user = User.objects.create_user(
            mobile="+919900001111",
            role=User.Role.TENANT,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.tenant = Tenant.objects.create(
            user=self.tenant_user,
            mobile_number="+919900001111",
            full_name="Test Tenant",
        )
        self.owner_user = User.objects.create_user(
            mobile="+919900002222",
            role=User.Role.OWNER,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        self.owner = Owner.objects.create(
            user=self.owner_user,
            mobile_number="+919900002222",
            full_name="Test Owner",
        )

    def test_catalog_seeded_in_database(self) -> None:
        res = self.client.get("/api/v1/support/catalog/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        data = res.data["data"]
        self.assertEqual(len(data["tenant"]), 5)
        self.assertEqual(len(data["owner"]), 5)
        self.assertEqual(SupportCategory.objects.count(), 10)
        self.assertEqual(SupportQuestion.objects.count(), 50)
        self.assertEqual(SupportAnswer.objects.count(), 50)
        self.assertTrue(SupportSettings.objects.filter(key="default").exists())

    def test_welcome_and_strict_user_type_separation(self) -> None:
        res = self.client.get("/api/v1/support/navigate/")
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        data = res.data["data"]
        self.assertEqual(data["screen"], "user_type_selection")
        self.assertIn("Welcome to Rennto Support", data["message"])
        self.assertEqual([o["id"] for o in data["options"]], ["tenant", "owner"])

        # Tenant flow never returns Owner categories
        tenant_res = self.client.post(
            "/api/v1/support/navigate/",
            {"action": "select_user_type", "userType": "tenant"},
            format="json",
        )
        self.assertEqual(tenant_res.status_code, status.HTTP_200_OK)
        t_data = tenant_res.data["data"]
        self.assertEqual(t_data["screen"], "category_selection")
        self.assertEqual(len(t_data["options"]), 5)
        self.assertNotIn("property_listing", [o["id"] for o in t_data["options"]])

        # Reject owner category under tenant
        bad_res = self.client.post(
            "/api/v1/support/navigate/",
            {"action": "select_category", "userType": "tenant", "categoryId": "property_listing"},
            format="json",
        )
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

    def test_solution_and_resolution_flow(self) -> None:
        sol_res = self.client.post(
            "/api/v1/support/navigate/",
            {
                "action": "select_question",
                "userType": "tenant",
                "categoryId": "complaints_safety",
                "questionId": "safety_concern",
            },
            format="json",
        )
        self.assertEqual(sol_res.status_code, status.HTTP_200_OK)
        sol_data = sol_res.data["data"]
        self.assertEqual(sol_data["screen"], "solution")
        self.assertTrue(sol_data["isEmergency"])
        self.assertIn("112", sol_data["emergencyNotice"])
        self.assertEqual(
            [o["action"] for o in sol_data["options"]],
            ["resolve_issue", "escalate_issue", "back_to_questions"],
        )

        resolved_res = self.client.post(
            "/api/v1/support/navigate/",
            {
                "action": "resolve_issue",
                "userType": "tenant",
                "categoryId": "complaints_safety",
                "questionId": "safety_concern",
            },
            format="json",
        )
        self.assertEqual(resolved_res.status_code, status.HTTP_200_OK)
        self.assertEqual(resolved_res.data["data"]["screen"], "resolved")
        self.assertIn("happy we could help", resolved_res.data["data"]["message"])

    @override_settings(RENNTO_SUPPORT_PHONE="+919542704244")
    def test_call_support_uses_configured_phone(self) -> None:
        res = self.client.post(
            "/api/v1/support/navigate/",
            {
                "action": "call_support",
                "userType": "owner",
                "categoryId": "payments_earnings",
                "questionId": "payment_issues",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        data = res.data["data"]
        self.assertTrue(data["phoneAvailable"])
        self.assertEqual(data["supportPhone"], "+919542704244")
        self.assertEqual(data["telUri"], "tel:+919542704244")
        self.assertEqual([o["id"] for o in data["options"]], ["dial_support", "return_help_center"])

    @override_settings(RENNTO_SUPPORT_PHONE="")
    def test_call_support_unavailable_offers_ticket(self) -> None:
        res = self.client.post(
            "/api/v1/support/navigate/",
            {
                "action": "call_support",
                "userType": "tenant",
                "categoryId": "rent_payments",
                "questionId": "payment_failed",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        data = res.data["data"]
        self.assertFalse(data["phoneAvailable"])
        self.assertIsNone(data["supportPhone"])
        self.assertEqual([o["id"] for o in data["options"]], ["create_ticket", "return_help_center"])

    def test_ticket_creation_and_isolation(self) -> None:
        self.client.force_authenticate(user=self.tenant_user)
        res = self.client.post(
            "/api/v1/support/tickets/",
            {
                "userType": "tenant",
                "categoryId": "rent_payments",
                "issueId": "payment_failed",
                "issueOptionId": "amount_debited_failed",
                "transactionReference": "ORD_98765",
            },
            format="json",
        )
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        ticket = res.data["data"]
        self.assertTrue(ticket["ticketReference"].startswith("SUP"))
        self.assertEqual(ticket["userIdRef"], self.tenant.id)
        self.assertEqual(ticket["contactPhone"], "+919900001111")
        self.assertEqual(SupportTicket.objects.count(), 1)

        # Reject sensitive credentials
        bad = self.client.post(
            "/api/v1/support/tickets/",
            {
                "userType": "tenant",
                "categoryId": "account_verification",
                "issueId": "login_issues",
                "issueDescription": "My password is abc",
            },
            format="json",
        )
        self.assertEqual(bad.status_code, status.HTTP_400_BAD_REQUEST)

        # Owner cannot see tenant's tickets
        self.client.force_authenticate(user=self.owner_user)
        owner_tickets = self.client.get("/api/v1/support/tickets/")
        self.assertEqual(owner_tickets.status_code, status.HTTP_200_OK)
        self.assertEqual(owner_tickets.data["data"], [])

    def test_config_auto_scopes_by_authenticated_role(self) -> None:
        self.client.force_authenticate(user=self.tenant_user)
        t_cfg = self.client.get("/api/v1/support/config/")
        self.assertEqual(t_cfg.status_code, status.HTTP_200_OK)
        t_init = t_cfg.data["data"]["initialScreen"]
        self.assertEqual(t_init["screen"], "category_selection")
        self.assertEqual(t_init["userType"], "tenant")
        self.assertNotIn("backOption", t_init)

        self.client.force_authenticate(user=self.owner_user)
        o_cfg = self.client.get("/api/v1/support/config/")
        self.assertEqual(o_cfg.status_code, status.HTTP_200_OK)
        o_init = o_cfg.data["data"]["initialScreen"]
        self.assertEqual(o_init["screen"], "category_selection")
        self.assertEqual(o_init["userType"], "owner")
        self.assertNotIn("backOption", o_init)

