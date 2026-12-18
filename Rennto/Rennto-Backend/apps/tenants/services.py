"""
Services facade for Tenant aggregate.
Delegates to focused domain and application use cases split cleanly by job:
1. Registration & Profile Management
2. Joining Requests Lifecycle (submit, get, update status, withdraw)
3. Aadhaar & ID Proof Verification (submit, review)
4. Bed & Room Allotment
5. Move-in Payment & Transaction Processing
"""
from __future__ import annotations

# 1. Registration & Profile Domain
from apps.registration.services import (
    get_tenant_profile_use_case,
    register_tenant_use_case,
    update_tenant_profile_use_case,
    verify_tenant_use_case,
)

# 2. Dynamic Rent & Pricing Domain
from apps.bookings.domain.pricing import (
    validate_and_calculate_rent,
)

# 3. Joining Requests Lifecycle
from apps.bookings.application.joining_requests import (
    create_tenant_joining_request_use_case,
    get_owner_joining_requests_use_case,
    get_tenant_active_stay_use_case,
    get_tenant_joining_requests_use_case,
    update_joining_request_status_use_case,
    withdraw_tenant_joining_request_use_case,
)

# 4. Identity & Aadhaar Verification
from apps.bookings.application.id_verification import (
    review_tenant_id_proof_use_case,
    submit_tenant_id_proof_use_case,
)

# 5. Allotment
from apps.bookings.application.allotment import (
    allot_room_and_bed_use_case,
)

# 6. Move-in Payments Domain
from apps.payments.services import (
    process_move_in_payment_use_case,
)

__all__ = [
    # Registration & Profile
    "register_tenant_use_case",
    "verify_tenant_use_case",
    "get_tenant_profile_use_case",
    "update_tenant_profile_use_case",
    # Pricing
    "validate_and_calculate_rent",
    # Joining Requests Lifecycle
    "create_tenant_joining_request_use_case",
    "get_tenant_joining_requests_use_case",
    "get_tenant_active_stay_use_case",
    "get_owner_joining_requests_use_case",
    "update_joining_request_status_use_case",
    "withdraw_tenant_joining_request_use_case",
    # Aadhaar & ID Proof Verification
    "submit_tenant_id_proof_use_case",
    "review_tenant_id_proof_use_case",
    # Allotment
    "allot_room_and_bed_use_case",
    # Move-in Payments
    "process_move_in_payment_use_case",
]
