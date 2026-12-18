"""Services facade for Bookings domain delegating to focused application use cases."""
from apps.bookings.domain.pricing import validate_and_calculate_rent
from apps.bookings.application.joining_requests import (
    create_tenant_joining_request_use_case,
    get_owner_joining_requests_use_case,
    get_tenant_joining_requests_use_case,
    update_joining_request_status_use_case,
    withdraw_tenant_joining_request_use_case,
)
from apps.bookings.application.id_verification import (
    review_tenant_id_proof_use_case,
    submit_tenant_id_proof_use_case,
)
from apps.bookings.application.allotment import (
    allot_room_and_bed_use_case,
)
from apps.bookings.application.scheduled_visits import (
    cancel_tenant_scheduled_visit_use_case,
    create_scheduled_visit_use_case,
    get_owner_scheduled_visits_use_case,
    get_tenant_scheduled_visits_use_case,
    update_scheduled_visit_status_use_case,
)

__all__ = [
    "validate_and_calculate_rent",
    "create_tenant_joining_request_use_case",
    "get_tenant_joining_requests_use_case",
    "get_owner_joining_requests_use_case",
    "update_joining_request_status_use_case",
    "withdraw_tenant_joining_request_use_case",
    "submit_tenant_id_proof_use_case",
    "review_tenant_id_proof_use_case",
    "allot_room_and_bed_use_case",
    "create_scheduled_visit_use_case",
    "get_tenant_scheduled_visits_use_case",
    "get_owner_scheduled_visits_use_case",
    "update_scheduled_visit_status_use_case",
    "cancel_tenant_scheduled_visit_use_case",
]
