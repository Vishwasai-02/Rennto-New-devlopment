"""Seed catalog data for Rennto Support categories, questions, and predefined answers."""
from __future__ import annotations

from typing import Any, Dict, List


def _tr(en: str) -> Dict[str, str]:
    return {"en": en}


def _sub(opt_id: str, label: str) -> Dict[str, Any]:
    return {"id": opt_id, "label": _tr(label)}


def _issue(
    issue_id: str,
    label: str,
    answer: str,
    sub_options: List[Dict[str, Any]],
    applicable_fields: List[str] | None = None,
    is_emergency: bool = False,
) -> Dict[str, Any]:
    return {
        "id": issue_id,
        "label": _tr(label),
        "answer": _tr(answer),
        "sub_options": sub_options,
        "applicable_fields": applicable_fields or [],
        "is_emergency": is_emergency,
    }


TENANT_CATEGORIES: List[Dict[str, Any]] = [
    {
        "id": "finding_property",
        "icon": "search",
        "label": _tr("Finding a Property"),
        "questions": [
            _issue(
                "find_pg_hostel",
                "Find PG / Hostel",
                "Open the Home tab and select Hostels / PG. You can filter listings by gender preference, room sharing (Single, 2-Sharing, 3-Sharing), AC/Non-AC options, and monthly rent.",
                [
                    _sub("no_pg_in_area", "No PG/Hostel shown in my area"),
                    _sub("filter_not_working", "Sharing or AC filter not updating"),
                    _sub("need_pg_recommendation", "Need help finding suitable PG options"),
                ],
                ["property_id"],
            ),
            _issue(
                "find_apartment",
                "Find an Apartment",
                "Select Apartments on the Home tab to browse 1 BHK, 2 BHK, 3 BHK, and family or bachelor flats. Tap any listing card to inspect monthly rent, deposit terms, and included amenities.",
                [
                    _sub("no_apartments_listed", "No apartments available in selected area"),
                    _sub("bhk_info_unclear", "BHK configuration or rent terms unclear"),
                ],
                ["property_id"],
            ),
            _issue(
                "search_by_location",
                "Search by Location",
                "Use the search bar at the top of the Tenant Home screen to search by city, locality, landmark, or property name. Enable location permission to view nearby properties first.",
                [
                    _sub("location_not_found", "Locality or city not appearing in search"),
                    _sub("map_gps_issue", "Nearby location results are inaccurate"),
                ],
            ),
            _issue(
                "property_availability",
                "Property Availability",
                "Open the property detail screen and tap Room & Bed Selection to view current bed or unit availability. Final availability depends on owner approval at booking time.",
                [
                    _sub("shows_available_but_full", "Listed as available but owner says full"),
                    _sub("bed_count_mismatch", "Room or bed availability looks outdated"),
                ],
                ["property_id"],
            ),
            _issue(
                "property_details",
                "Property Details",
                "Each property page shows uploaded photos, monthly rent, security deposit, AC extra charges, rules, and amenities such as WiFi, food, or laundry.",
                [
                    _sub("missing_photos_amenities", "Photos or amenities missing on listing"),
                    _sub("unclear_rent_deposit", "Rent, deposit, or AC charge details unclear"),
                ],
                ["property_id"],
            ),
        ],
    },
    {
        "id": "booking_visits",
        "icon": "calendar-check",
        "label": _tr("Booking & Visits"),
        "questions": [
            _issue(
                "schedule_property_visit",
                "Schedule Property Visit",
                "On any property page, tap Schedule Visit, select your preferred date and time slot, and submit. You can view, reschedule, or cancel upcoming visits in Profile -> Scheduled Visits.",
                [
                    _sub("cannot_submit_visit", "Unable to submit visit schedule"),
                    _sub("reschedule_visit_help", "Need help rescheduling or cancelling visit"),
                ],
                ["property_id"],
            ),
            _issue(
                "booking_process",
                "Booking Process",
                "Select a property, choose your preferred room/bed sharing and AC option, and submit a Request to Join. The property owner reviews your request and ID proof before confirming allotment and move-in payment.",
                [
                    _sub("stuck_at_request", "Unable to complete Request to Join"),
                    _sub("id_upload_issue", "Issue uploading ID proof during booking"),
                ],
                ["property_id", "booking_id"],
            ),
            _issue(
                "cancel_booking",
                "Cancel a Booking",
                "Pending joining requests can be withdrawn from Profile -> Request History before owner approval. If payment has already been made, cancellation and refund depend on the property's cancellation policy.",
                [
                    _sub("withdraw_button_missing", "Cannot withdraw pending joining request"),
                    _sub("cancel_after_payment", "Need cancellation help after payment"),
                ],
                ["property_id", "booking_id"],
            ),
            _issue(
                "booking_confirmation",
                "Booking Confirmation",
                "Check your real-time joining request status (Pending, Approved, or Rejected) in Profile -> Request History. A booking is only confirmed after owner approval and verified payment.",
                [
                    _sub("pending_too_long", "Joining request pending for too long"),
                    _sub("paid_not_confirmed", "Paid move-in amount but booking not updated"),
                ],
                ["property_id", "booking_id", "transaction_reference"],
            ),
            _issue(
                "contact_property_owner",
                "Contact Property Owner",
                "Once your visit is scheduled or joining request is submitted, owner contact details for that property appear on your visit or stay screen.",
                [
                    _sub("owner_unreachable", "Property owner not responding to calls/visits"),
                    _sub("wrong_contact_listed", "Listed owner contact number is unreachable"),
                ],
                ["property_id", "booking_id"],
            ),
        ],
    },
    {
        "id": "rent_payments",
        "icon": "wallet",
        "label": _tr("Rent & Payments"),
        "questions": [
            _issue(
                "security_deposit",
                "Security Deposit",
                "Security deposit amounts are shown on each property listing before you submit a joining request. Deposit refunds and any applicable deductions upon vacating follow your stay agreement and owner settlement review.",
                [
                    _sub("deposit_refund_delay", "Security deposit refund delayed after vacating"),
                    _sub("deposit_dispute", "Disagreement over deposit deduction"),
                ],
                ["property_id", "booking_id", "transaction_reference"],
            ),
            _issue(
                "rent_payment",
                "Rent Payment",
                "Active tenants can pay monthly rent from the My Stay or Payments screen using UPI, cards, or net banking. Verified receipts appear in Profile -> Payment History.",
                [
                    _sub("rent_amount_incorrect", "Displayed rent or due amount looks incorrect"),
                    _sub("receipt_missing", "Paid rent but receipt not showing in history"),
                ],
                ["property_id", "booking_id", "transaction_reference"],
            ),
            _issue(
                "payment_failed",
                "Payment Failed",
                "Check your bank or UPI transaction status before retrying. Do not pay twice immediately if funds were debited. If money was deducted and status did not update within 30 minutes, submit a support ticket with your transaction reference.",
                [
                    _sub("amount_debited_failed", "Amount debited from bank but payment shows failed"),
                    _sub("duplicate_payment", "Charged twice for the same rent or booking"),
                    _sub("gateway_error", "Checkout screen failed to load"),
                ],
                ["property_id", "booking_id", "transaction_reference"],
            ),
            _issue(
                "refund_status",
                "Refund Status",
                "Approved refunds to your original payment method are typically processed within 5 to 7 business days depending on your bank. Refund eligibility is subject to verification.",
                [
                    _sub("refund_past_7_days", "Refund not received after 7 business days"),
                    _sub("refund_status_check", "Need current status of initiated refund"),
                ],
                ["booking_id", "transaction_reference"],
            ),
            _issue(
                "rental_charges",
                "Rental Charges",
                "Rental charges include base room/unit rent plus any AC extra charge or utility fees specified on the property listing. Review the full fee breakdown before confirming payment.",
                [
                    _sub("unexpected_extra_charge", "Unexpected extra charges added"),
                    _sub("ac_charge_query", "Question about AC or electricity charges"),
                ],
                ["property_id", "booking_id"],
            ),
        ],
    },
    {
        "id": "account_verification",
        "icon": "shield-check",
        "label": _tr("Account & Verification"),
        "questions": [
            _issue(
                "create_tenant_account",
                "Create Tenant Account",
                "Select Tenant on the role selection screen, enter your 10-digit mobile number, verify with OTP, and complete your basic profile details.",
                [
                    _sub("registration_error", "Error while completing registration"),
                    _sub("mobile_already_used", "Mobile number already registered issue"),
                ],
            ),
            _issue(
                "login_issues",
                "Login Issues",
                "Ensure you enter the 10-digit mobile number registered as a Tenant and have network connectivity to receive your OTP. Never share your OTP with anyone.",
                [
                    _sub("otp_not_received", "OTP not received on mobile number"),
                    _sub("session_logged_out", "Account logged out unexpectedly"),
                ],
            ),
            _issue(
                "tenant_kyc_verification",
                "Tenant KYC Verification",
                "Upload clear front and back images of your Aadhaar or government ID when submitting a joining request. Verification is reviewed by the property owner or compliance team.",
                [
                    _sub("kyc_rejected", "ID proof was rejected"),
                    _sub("kyc_pending_review", "KYC verification still pending"),
                ],
                ["property_id", "booking_id"],
            ),
            _issue(
                "update_profile",
                "Update Profile",
                "Go to Profile and tap Edit to update your full name, emergency contact, occupation, permanent address, or profile photo.",
                [
                    _sub("profile_save_failed", "Changes not saving on Edit Profile"),
                    _sub("change_mobile_request", "Need help regarding registered mobile number"),
                ],
            ),
            _issue(
                "account_security",
                "Account Security",
                "Rennto uses passwordless OTP login. Never share OTPs, full bank credentials, or card CVVs with anyone claiming to be Rennto staff.",
                [
                    _sub("unauthorized_access", "Suspected unauthorized account access"),
                    _sub("scam_otp_request", "Someone asked for my OTP or card details"),
                ],
            ),
        ],
    },
    {
        "id": "complaints_safety",
        "icon": "alert-triangle",
        "label": _tr("Complaints & Safety"),
        "questions": [
            _issue(
                "report_fake_property",
                "Report Fake Property",
                "Do not transfer money outside verified channels if a listing looks suspicious. Submit a support ticket with the Property ID so our trust and safety team can investigate.",
                [
                    _sub("fake_photos_listing", "Property does not exist at listed address"),
                    _sub("demanding_off_app_money", "Asking for advance outside official flow"),
                ],
                ["property_id"],
            ),
            _issue(
                "report_property_owner",
                "Report Property Owner",
                "If you experienced misconduct or policy violations by a property owner, submit a support ticket with the Property ID. For immediate threats to personal safety, contact local police (100 / 112) immediately.",
                [
                    _sub("owner_misconduct", "Harassment or unprofessional behavior"),
                    _sub("owner_agreement_breach", "Refusing agreed stay or deposit terms"),
                ],
                ["property_id", "booking_id"],
                is_emergency=True,
            ),
            _issue(
                "property_not_as_described",
                "Property Not as Described",
                "If room condition, sharing type, or amenities differ significantly from the listing, log a maintenance issue in Service Desk for active stays or submit a support ticket with the Property ID.",
                [
                    _sub("amenities_missing", "Promised amenities (WiFi/AC/Food) missing"),
                    _sub("room_condition_poor", "Room hygiene or safety standards poor"),
                ],
                ["property_id", "booking_id"],
            ),
            _issue(
                "safety_concern",
                "Safety Concern",
                "Your safety comes first. If you face an immediate physical, medical, or fire emergency, call local emergency services immediately (Police: 100, Ambulance: 108, Emergency: 112). For non-emergency safety concerns, submit a support ticket.",
                [
                    _sub("building_safety_hazard", "Building electrical, fire, or lock hazard"),
                    _sub("urgent_personal_safety", "Personal safety or security concern at property"),
                ],
                ["property_id", "booking_id"],
                is_emergency=True,
            ),
            _issue(
                "other_complaint",
                "Other Complaint",
                "For hostel maintenance requests (plumbing, WiFi, cleaning), use Tenant Service Desk. For platform-level complaints, submit a support ticket so our team can review your case.",
                [
                    _sub("service_desk_unattended", "Maintenance issue unresolved by owner"),
                    _sub("app_general_complaint", "Other platform or service complaint"),
                ],
                ["property_id", "booking_id"],
            ),
        ],
    },
]


OWNER_CATEGORIES: List[Dict[str, Any]] = [
    {
        "id": "property_listing",
        "icon": "building",
        "label": _tr("Property Listing"),
        "questions": [
            _issue(
                "add_new_property",
                "Add New Property",
                "Go to Account -> Add Extra Property (or complete registration) to enter your Hostel, PG, or Apartment details, floor/room layout, rent, deposit, and amenities.",
                [
                    _sub("add_property_error", "Error while saving new property"),
                    _sub("room_layout_help", "Need help configuring floors or rooms"),
                ],
                ["property_id"],
            ),
            _issue(
                "edit_property_details",
                "Edit Property Details",
                "Open My Property or Account -> Edit Building to update floors, rooms, sharing types, rent, AC charges, security deposit, and property facilities.",
                [
                    _sub("edit_not_saving", "Edited property details not updating"),
                    _sub("rent_update_issue", "Unable to update room rent or deposit"),
                ],
                ["property_id"],
            ),
            _issue(
                "upload_property_photos",
                "Upload Property Photos",
                "Open Account -> Property Images to add cover and gallery photos (up to 30 images). Clear photos of rooms and common areas improve tenant trust.",
                [
                    _sub("photo_upload_failed", "Image upload failing or timing out"),
                    _sub("cannot_delete_photo", "Unable to remove or replace old photo"),
                ],
                ["property_id"],
            ),
            _issue(
                "listing_approval",
                "Listing Approval",
                "New property listings undergo verification before going live to tenants. Approval depends on complete property details and valid owner KYC.",
                [
                    _sub("approval_delayed", "Property listing under review for over 48 hours"),
                    _sub("approval_requirements", "Clarification on listing approval requirements"),
                ],
                ["property_id"],
            ),
            _issue(
                "remove_property_listing",
                "Remove Property Listing",
                "Ensure active tenant stays and pending bookings are settled first, then submit a support ticket with the Property ID to deactivate or remove a listing.",
                [
                    _sub("deactivate_listing", "Request to hide or deactivate property listing"),
                    _sub("duplicate_listing", "Remove a duplicate property listing"),
                ],
                ["property_id"],
            ),
        ],
    },
    {
        "id": "property_verification",
        "icon": "file-check",
        "label": _tr("Property Verification"),
        "questions": [
            _issue(
                "owner_kyc_verification",
                "Owner KYC Verification",
                "Ensure your owner profile includes valid government ID details (Aadhaar, PAN, or Voter ID) matching your registered mobile account for verification review.",
                [
                    _sub("owner_kyc_update", "Need to update owner KYC details"),
                    _sub("owner_kyc_stuck", "Owner KYC pending verification"),
                ],
                ["property_id"],
            ),
            _issue(
                "property_document_verification",
                "Property Document Verification",
                "Property verification may require proof of ownership or authorization to manage the premises. Submit clear, uncropped documents when requested.",
                [
                    _sub("doc_upload_help", "Need help submitting property documents"),
                    _sub("doc_clarification", "Question about accepted ownership documents"),
                ],
                ["property_id"],
            ),
            _issue(
                "schedule_inspection",
                "Schedule Inspection",
                "On-site or virtual property inspections are scheduled once initial property and KYC details are complete. Submit a support ticket to request or reschedule an inspection slot.",
                [
                    _sub("request_inspection_slot", "Request property verification inspection"),
                    _sub("reschedule_inspection", "Reschedule planned inspection"),
                ],
                ["property_id"],
            ),
            _issue(
                "verification_pending",
                "Verification Pending",
                "Verification checks typically take 24 to 48 business hours after all property details, photos, and owner KYC are submitted.",
                [
                    _sub("pending_over_48h", "Verification pending for more than 48 hours"),
                    _sub("check_missing_info", "Check if any document or info is missing"),
                ],
                ["property_id"],
            ),
            _issue(
                "verification_rejected",
                "Verification Rejected",
                "Listings or KYC are rejected if ID proof is unclear, property address details are incomplete, or submitted information does not match. Review and submit updated details or raise a ticket.",
                [
                    _sub("clarify_rejection_reason", "Need exact reason for verification rejection"),
                    _sub("resubmit_for_review", "Updated details ready for re-verification"),
                ],
                ["property_id"],
            ),
        ],
    },
    {
        "id": "tenant_management",
        "icon": "users",
        "label": _tr("Tenant Management"),
        "questions": [
            _issue(
                "view_tenant_enquiries",
                "View Tenant Enquiries",
                "Open Service Desk or Account -> Advance Booking Requests to view incoming tenant visit schedules and joining enquiries for your active property.",
                [
                    _sub("enquiries_not_visible", "Tenant visits or enquiries not appearing"),
                    _sub("notification_missing", "Not receiving enquiry alerts"),
                ],
                ["property_id"],
            ),
            _issue(
                "contact_interested_tenants",
                "Contact Interested Tenants",
                "You can view contact details of tenants who scheduled a visit or submitted a joining request inside Service Desk and Scheduled Visits.",
                [
                    _sub("tenant_contact_missing", "Tenant phone number missing on request"),
                    _sub("tenant_no_show", "Tenant missed scheduled visit"),
                ],
                ["property_id", "booking_id"],
            ),
            _issue(
                "manage_bookings",
                "Manage Bookings",
                "Go to Account -> Advance Booking Requests or Service Desk to approve or reject joining requests, assign rooms/beds, and track move-in payment status.",
                [
                    _sub("cannot_approve_booking", "Unable to approve or reject joining request"),
                    _sub("bed_allocation_conflict", "Bed allocation conflict on booking"),
                ],
                ["property_id", "booking_id"],
            ),
            _issue(
                "tenant_verification",
                "Tenant Verification",
                "Review submitted Aadhaar front/back ID proofs from Account -> Tenant Details or inside the joining request review panel before approving.",
                [
                    _sub("id_proof_not_loading", "Tenant ID proof image not loading"),
                    _sub("otp_tenant_onboarding", "Issue during OTP-verified tenant onboarding"),
                ],
                ["property_id", "booking_id"],
            ),
            _issue(
                "manage_occupancy",
                "Manage Occupancy",
                "Use the My Property dashboard to tap any bed/room to register a tenant, view occupant details, or process vacating/room-change requests.",
                [
                    _sub("vacate_bed_not_freed", "Bed still shows occupied after tenant vacated"),
                    _sub("room_transfer_issue", "Issue moving tenant to another room/bed"),
                ],
                ["property_id", "booking_id"],
            ),
        ],
    },
    {
        "id": "payments_earnings",
        "icon": "wallet",
        "label": _tr("Payments & Earnings"),
        "questions": [
            _issue(
                "receive_rent_payments",
                "Receive Rent Payments",
                "Tenants can pay rent digitally through Rennto checkout or you can record offline payments in the Revenue / Payments tab after verifying receipt.",
                [
                    _sub("tenant_payment_not_showing", "Tenant says paid but status not updated"),
                    _sub("mark_paid_error", "Error marking rent payment as paid"),
                ],
                ["property_id", "transaction_reference"],
            ),
            _issue(
                "security_deposit_management",
                "Security Deposit Management",
                "Track tenant deposits alongside move-in and vacate records. Review pending maintenance or unpaid rent dues before finalizing deposit settlements.",
                [
                    _sub("deposit_record_mismatch", "Deposit amount mismatch in tenant record"),
                    _sub("vacate_settlement_help", "Help with vacate deposit settlement"),
                ],
                ["property_id", "booking_id"],
            ),
            _issue(
                "payment_settlement",
                "Payment Settlement",
                "Online payments collected via the payment gateway follow standard banking settlement cycles (typically T+1 to T+3 business days), subject to gateway verification.",
                [
                    _sub("settlement_delayed", "Settlement delayed beyond expected cycle"),
                    _sub("payout_account_query", "Question about payout settlement details"),
                ],
                ["property_id", "transaction_reference"],
            ),
            _issue(
                "transaction_history",
                "Transaction History",
                "Open the Revenue tab or Account -> Payment History to inspect rent receipts, tenant payments, and property expenses filtered by property and month.",
                [
                    _sub("missing_transaction", "Specific transaction missing from history"),
                    _sub("export_statement_help", "Need help reviewing monthly statement"),
                ],
                ["property_id", "transaction_reference"],
            ),
            _issue(
                "payment_issues",
                "Payment Issues",
                "Never share full bank credentials, CVV, or OTPs. For uncredited online tenant payments or ledger discrepancies, submit a support ticket with the Property ID and transaction reference.",
                [
                    _sub("reconciliation_mismatch", "Collected amount and ledger total do not match"),
                    _sub("gateway_settlement_error", "Failed or reversed online tenant payment"),
                ],
                ["property_id", "transaction_reference"],
            ),
        ],
    },
    {
        "id": "account_support",
        "icon": "settings",
        "label": _tr("Account & Support"),
        "questions": [
            _issue(
                "owner_account_setup",
                "Owner Account Setup",
                "Select Property Owner during registration, verify your mobile number via OTP, add identity proof, and create your first property listing.",
                [
                    _sub("multi_property_setup", "Help adding or switching between properties"),
                    _sub("setup_incomplete", "Account setup stuck or incomplete"),
                ],
                ["property_id"],
            ),
            _issue(
                "owner_login_issues",
                "Login Issues",
                "Log in using the 10-digit mobile number registered as an Owner and enter the OTP sent to your phone. Never share your OTP with anyone.",
                [
                    _sub("owner_otp_missing", "OTP not received for Owner login"),
                    _sub("wrong_account_loaded", "Wrong property loaded after login"),
                ],
            ),
            _issue(
                "update_owner_profile",
                "Update Owner Profile",
                "Go to Account and tap Edit Profile or your avatar to update your name, emergency contact, or profile photo. Use Settings -> Switch Account to change active property.",
                [
                    _sub("owner_profile_error", "Unable to save owner profile changes"),
                    _sub("switch_account_issue", "Switch Account not showing all properties"),
                ],
                ["property_id"],
            ),
            _issue(
                "listing_visibility",
                "Listing Visibility",
                "Only verified/active properties with valid room availability appear in tenant search results. Ensure your property status is active and room configurations are saved.",
                [
                    _sub("property_not_in_search", "Active property not visible to tenants"),
                    _sub("wrong_city_locality", "Property showing under wrong location"),
                ],
                ["property_id"],
            ),
            _issue(
                "report_problem",
                "Report a Problem",
                "For technical errors, tenant disputes, or account issues, submit a support ticket below so our support team can investigate with your Property ID.",
                [
                    _sub("app_bug_crash", "App feature error or data not syncing"),
                    _sub("tenant_dispute_escalation", "Need Rennto support for tenant dispute"),
                ],
                ["property_id", "booking_id"],
            ),
        ],
    },
]

