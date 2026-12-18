"""Integration tests for Tenant Book Hostel -> Request to Join -> Owner Service Desk flow."""
from datetime import date, timedelta
from decimal import Decimal
import pytest
from rest_framework import status
from rest_framework.test import APIClient
from rest_framework_simplejwt.tokens import RefreshToken

from apps.identity.models import User
from apps.owners.models import Owner
from apps.properties.models import BuildingFloor, BuildingRoom, Property
from apps.tenants.models import Tenant, TenantJoiningRequest


def make_client_for_user(user: User, role: str) -> APIClient:
    token = RefreshToken.for_user(user)
    token["role"] = role
    client = APIClient()
    client.credentials(HTTP_AUTHORIZATION=f"Bearer {token.access_token}")
    return client


@pytest.fixture
def test_setup(db):
    # 1. Create Owner 1
    owner_user1 = User.objects.create_user(
        mobile="+919111111111",
        password="Password123!",
        role=User.Role.OWNER,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    owner1 = Owner.objects.create(
        user=owner_user1,
        mobile_number="+919111111111",
        full_name="Rajesh Sharma (Owner 1)",
        is_verified=True,
    )

    # 2. Create Owner 2 (Different Owner)
    owner_user2 = User.objects.create_user(
        mobile="+919222222222",
        password="Password123!",
        role=User.Role.OWNER,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    owner2 = Owner.objects.create(
        user=owner_user2,
        mobile_number="+919222222222",
        full_name="Vikram Singh (Owner 2)",
        is_verified=True,
    )

    # 3. Create Tenant
    tenant_user = User.objects.create_user(
        mobile="+919333333333",
        password="Password123!",
        role=User.Role.TENANT,
        is_mobile_verified=True,
        status=User.Status.ACTIVE,
    )
    tenant = Tenant.objects.create(
        user=tenant_user,
        mobile_number="+919333333333",
        full_name="Aarav Reddy (Tenant)",
        is_verified=True,
    )

    # 4. Create Property for Owner 1 with layout & rooms
    prop1 = Property.objects.create(
        property_code="PRP-TEST-001",
        owner=owner1,
        name="Serene Heights Hostel",
        stay_type="Hostel",
        property_type=Property.PropertyType.HOSTEL,
        status=Property.Status.ACTIVE,
        basic_rent=Decimal("6000.00"),
        security_deposit=Decimal("10000.00"),
        ac_extra_charge=Decimal("1500.00"),
        layout_data=[
            {
                "name": "Floor 1",
                "rooms": [
                    {
                        "number": "101",
                        "sharing": "2 Sharing",
                        "acType": "AC",
                        "isAc": True,
                        "rent": 7500.00,
                    },
                    {
                        "number": "102",
                        "sharing": "1 Sharing",
                        "acType": "Non AC",
                        "isAc": False,
                        "rent": 9000.00,
                    },
                ],
            }
        ],
    )
    floor1 = BuildingFloor.objects.create(property=prop1, name="Floor 1", floor_number=1)
    BuildingRoom.objects.create(
        floor=floor1,
        number="101",
        sharing="2 Sharing",
        bed_count=2,
        ac_type=BuildingRoom.ACType.AC,
        is_ac=True,
        rent=Decimal("7500.00"),
    )
    BuildingRoom.objects.create(
        floor=floor1,
        number="102",
        sharing="1 Sharing",
        bed_count=1,
        ac_type=BuildingRoom.ACType.NON_AC,
        is_ac=False,
        rent=Decimal("9000.00"),
    )

    # 5. Create Property for Owner 2
    prop2 = Property.objects.create(
        property_code="PRP-TEST-002",
        owner=owner2,
        name="Green Villa Stay",
        stay_type="Hostel",
        property_type=Property.PropertyType.HOSTEL,
        status=Property.Status.ACTIVE,
        basic_rent=Decimal("5000.00"),
        security_deposit=Decimal("8000.00"),
        ac_extra_charge=Decimal("1000.00"),
    )

    return {
        "tenant_user": tenant_user,
        "tenant": tenant,
        "tenant_client": make_client_for_user(tenant_user, "TENANT"),
        "owner1_user": owner_user1,
        "owner1": owner1,
        "owner1_client": make_client_for_user(owner_user1, "OWNER"),
        "owner2_user": owner_user2,
        "owner2": owner2,
        "owner2_client": make_client_for_user(owner_user2, "OWNER"),
        "prop1": prop1,
        "prop2": prop2,
    }


@pytest.mark.django_db
class TestTenantJoiningRequestFlow:
    def test_tenant_submits_joining_request_and_owner_approves(self, test_setup):
        tc = test_setup["tenant_client"]
        o1c = test_setup["owner1_client"]
        o2c = test_setup["owner2_client"]
        prop1 = test_setup["prop1"]

        future_date = (date.today() + timedelta(days=5)).strftime("%Y-%m-%d")

        # 1. Tenant submits Request to Join
        res = tc.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(prop1.id),
                "checkInDate": future_date,
                "roomAcType": "AC",
                "sharing": "2 Sharing",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED
        data = res.json()["data"]
        req_id = data["id"]
        assert data["propertyName"] == "Serene Heights Hostel"
        assert data["roomAcType"] == "AC"
        assert data["sharing"] == "2 Sharing"
        assert data["status"] == "Pending"
        assert Decimal(data["monthlyRent"]) == Decimal("7500.00")  # Validated from room layout

        # 2. Duplicate submission prevention
        dup_res = tc.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(prop1.id),
                "checkInDate": future_date,
                "roomAcType": "AC",
                "sharing": "2 Sharing",
            },
            format="json",
        )
        assert dup_res.status_code == status.HTTP_409_CONFLICT

        # 3. Owner 1 queries Service Desk joining requests -> Sees the request
        o1_res = o1c.get("/api/v1/owners/joining-requests/")
        assert o1_res.status_code == status.HTTP_200_OK
        o1_data = o1_res.json()["data"]
        assert len(o1_data) == 1
        assert o1_data[0]["id"] == req_id
        assert o1_data[0]["tenantName"] == "Aarav Reddy (Tenant)"
        assert o1_data[0]["phone"] == "+919333333333"

        # 4. Owner 2 queries joining requests -> Receives 0 requests (Strict isolation)
        o2_res = o2c.get("/api/v1/owners/joining-requests/")
        assert o2_res.status_code == status.HTTP_200_OK
        assert len(o2_res.json()["data"]) == 0

        # 5. Owner 2 attempts to approve Owner 1's request -> 403 Forbidden
        o2_action = o2c.patch(
            f"/api/v1/owners/joining-requests/{req_id}/status/",
            {"status": "Approved"},
            format="json",
        )
        assert o2_action.status_code == status.HTTP_403_FORBIDDEN

        # 6. Owner 1 approves the request -> Status becomes Approved
        approve_res = o1c.patch(
            f"/api/v1/owners/joining-requests/{req_id}/status/",
            {"status": "Approved", "adminNote": "Welcome to Serene Heights!"},
            format="json",
        )
        assert approve_res.status_code == status.HTTP_200_OK
        assert approve_res.json()["data"]["status"] == "Approved"

        # 7. Tenant views their submitted requests -> Status updated to Approved
        tenant_list = tc.get("/api/v1/tenants/joining-requests/")
        assert tenant_list.status_code == status.HTTP_200_OK
        t_data = tenant_list.json()["data"]
        assert len(t_data) == 1
        assert t_data[0]["status"] == "Approved"
        assert t_data[0]["adminNote"] == "Welcome to Serene Heights!"

    def test_past_check_in_date_rejected(self, test_setup):
        tc = test_setup["tenant_client"]
        prop1 = test_setup["prop1"]

        past_date = (date.today() - timedelta(days=2)).strftime("%Y-%m-%d")
        res = tc.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(prop1.id),
                "checkInDate": past_date,
                "roomAcType": "Non-AC",
                "sharing": "1 Sharing",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_400_BAD_REQUEST

    def test_same_phone_number_separate_identities(self, db):
        # A phone number used for both Owner and Tenant
        shared_phone = "+919444444444"
        shared_user = User.objects.create_user(
            mobile=shared_phone,
            password="Password123!",
            role=User.Role.OWNER,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        owner = Owner.objects.create(
            user=shared_user,
            mobile_number=shared_phone,
            full_name="Shared Owner",
        )
        tenant = Tenant.objects.create(
            user=shared_user,
            mobile_number=shared_phone,
            full_name="Shared Tenant",
        )
        prop = Property.objects.create(
            property_code="PRP-SHARED-01",
            owner=owner,
            name="Shared Property",
            basic_rent=Decimal("5500.00"),
        )

        owner_client = make_client_for_user(shared_user, "OWNER")
        tenant_client = make_client_for_user(shared_user, "TENANT")

        # Tenant client submits request
        next_week = (date.today() + timedelta(days=7)).strftime("%Y-%m-%d")
        sub_res = tenant_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(prop.id),
                "checkInDate": next_week,
                "roomAcType": "Non-AC",
                "sharing": "1 Sharing",
            },
            format="json",
        )
        assert sub_res.status_code == status.HTTP_201_CREATED

        # Owner client sees it in their Service Desk
        req_list = owner_client.get("/api/v1/owners/joining-requests/")
        assert req_list.status_code == status.HTTP_200_OK
        assert len(req_list.json()["data"]) == 1

        # Tenant client cannot access Owner API
        forbidden_res = tenant_client.get("/api/v1/owners/joining-requests/")
        assert forbidden_res.status_code == status.HTTP_403_FORBIDDEN

    def test_complete_joining_flow_withdraw_and_id_proof(self, test_setup):
        """
        Tests the complete end-to-end flow:
        1. Tenant submits joining request (Book Now -> Request to Join -> Pending)
        2. Tenant withdraws pending request (Withdraw Request -> Withdrawn)
        3. Tenant re-submits fresh request to join
        4. Tenant cannot upload ID proof while request is still Pending
        5. Owner accepts/approves joining request -> Status is Approved
        6. Tenant uploads Aadhaar Front and Back ID proof -> ID proof status is Submitted
        7. Owner reviews and approves the ID proof -> ID proof status is Approved & Tenant is verified!
        """
        setup = test_setup
        tenant_client = setup["tenant_client"]
        owner_client = setup["owner1_client"]
        prop1 = setup["prop1"]

        check_in = (date.today() + timedelta(days=2)).strftime("%Y-%m-%d")

        # 1. Tenant submits Request to Join
        res = tenant_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(prop1.id),
                "checkInDate": check_in,
                "roomAcType": "AC",
                "sharing": "2 Sharing",
                "monthlyRent": 7500.00,
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED
        req_id = res.json()["data"]["id"]
        assert res.json()["data"]["status"] == "Pending"
        assert res.json()["data"]["idProofStatus"] == "Not Submitted"

        # 2. Tenant withdraws the request
        withdraw_res = tenant_client.post(
            f"/api/v1/tenants/joining-requests/{req_id}/withdraw/",
            format="json",
        )
        assert withdraw_res.status_code == status.HTTP_200_OK
        assert withdraw_res.json()["data"]["status"] == "Withdrawn"

        # Tenant cannot withdraw again
        withdrawn_again = tenant_client.post(
            f"/api/v1/tenants/joining-requests/{req_id}/withdraw/",
            format="json",
        )
        assert withdrawn_again.status_code == status.HTTP_400_BAD_REQUEST

        # 3. Tenant re-submits a new Request to Join
        res2 = tenant_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(prop1.id),
                "checkInDate": check_in,
                "roomAcType": "AC",
                "sharing": "2 Sharing",
                "monthlyRent": 7500.00,
            },
            format="json",
        )
        assert res2.status_code == status.HTTP_201_CREATED
        new_req_id = res2.json()["data"]["id"]
        assert res2.json()["data"]["status"] == "Pending"

        # 4. Tenant cannot upload ID proof before Owner accepts
        dummy_front = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAD..."
        dummy_back = "data:image/jpeg;base64,/9j/4AAQSkZJRgABAQEASABIAAE..."
        early_upload = tenant_client.post(
            f"/api/v1/tenants/joining-requests/{new_req_id}/id-proof/",
            {
                "aadhaarNumber": "123456789012",
                "aadhaarFrontImage": dummy_front,
                "aadhaarBackImage": dummy_back,
            },
            format="json",
        )
        assert early_upload.status_code == status.HTTP_400_BAD_REQUEST

        # 5. Owner accepts the joining request
        accept_res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{new_req_id}/status/",
            {"status": "Approved", "adminNote": "Welcome! Please submit your Aadhaar proof."},
            format="json",
        )
        assert accept_res.status_code == status.HTTP_200_OK
        assert accept_res.json()["data"]["status"] == "Approved"

        # 6. Tenant uploads Aadhaar Front and Back images
        # Invalid Aadhaar digits validation
        bad_aadhaar = tenant_client.post(
            f"/api/v1/tenants/joining-requests/{new_req_id}/id-proof/",
            {
                "aadhaarNumber": "12345",  # Too short
                "aadhaarFrontImage": dummy_front,
                "aadhaarBackImage": dummy_back,
            },
            format="json",
        )
        assert bad_aadhaar.status_code == status.HTTP_400_BAD_REQUEST

        # Valid upload
        upload_res = tenant_client.post(
            f"/api/v1/tenants/joining-requests/{new_req_id}/id-proof/",
            {
                "aadhaarNumber": "987654321098",
                "aadhaarFrontImage": dummy_front,
                "aadhaarBackImage": dummy_back,
            },
            format="json",
        )
        assert upload_res.status_code == status.HTTP_200_OK
        uploaded_data = upload_res.json()["data"]
        assert uploaded_data["idProofStatus"] == "Submitted"
        assert uploaded_data["aadhaarNumber"] == "987654321098"
        assert uploaded_data["aadhaarFrontImage"] == dummy_front
        assert uploaded_data["aadhaarBackImage"] == dummy_back
        assert uploaded_data["idProofSubmittedAt"] != ""

        # 7. Owner reviews and approves Tenant's ID Proof
        # Another owner cannot review this request
        wrong_owner_client = setup["owner2_client"]
        unauth_review = wrong_owner_client.patch(
            f"/api/v1/owners/joining-requests/{new_req_id}/id-proof/",
            {"status": "Approved", "adminNote": "Verified"},
            format="json",
        )
        assert unauth_review.status_code == status.HTTP_403_FORBIDDEN

        # Property owner approves the ID proof
        review_res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{new_req_id}/id-proof/",
            {"status": "Approved", "adminNote": "Aadhaar Card successfully verified."},
            format="json",
        )
        assert review_res.status_code == status.HTTP_200_OK
        reviewed_data = review_res.json()["data"]
        assert reviewed_data["idProofStatus"] == "Approved"
        assert reviewed_data["idProofAdminNote"] == "Aadhaar Card successfully verified."
        assert reviewed_data["idProofReviewedAt"] != ""

        # Check that tenant profile is verified
        tenant_profile_res = tenant_client.get("/api/v1/tenants/me/")
        assert tenant_profile_res.json()["data"]["isVerified"] is True

        # 8. Tenant makes Move-in Payment (Advance or Full Payment)
        pay_res = tenant_client.post(
            f"/api/v1/tenants/joining-requests/{new_req_id}/pay/",
            {
                "paymentType": "Advance",
                "paidAmount": "2000.00",
                "transactionId": "TXN_UPI_MOVEIN_12345",
                "paymentProofImage": "data:image/jpeg;base64,dummy_receipt",
            },
            format="json",
        )
        assert pay_res.status_code == status.HTTP_200_OK
        pay_data = pay_res.json()["data"]
        assert pay_data["paymentStatus"] == "Advance Paid"
        assert pay_data["paymentType"] == "Advance"
        assert pay_data["paidAmount"] == "2000.00"
        assert pay_data["paymentTransactionId"] == "TXN_UPI_MOVEIN_12345"
        assert pay_data["paidAt"] != ""

    def test_existing_resident_joining_flow(self, test_setup):
        """Test Existing Resident flow with past check-in date, custom rent, Aadhaar front/back, and owner approval."""
        tenant_client = make_client_for_user(test_setup["tenant_user"], User.Role.TENANT)
        owner_client = make_client_for_user(test_setup["owner1_user"], User.Role.OWNER)

        past_check_in = str(date.today() - timedelta(days=90))
        res = tenant_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(test_setup["prop1"].id),
                "roomType": "Double",
                "checkInDate": past_check_in,
                "notes": "Existing resident living in room 101 since 3 months ago",
                "category": "Existing Resident",
                "floor": "1",
                "roomNumber": "101",
                "bedNumber": "2",
                "aadhaarNumber": "987654321098",
                "aadhaarFrontImage": "data:image/jpeg;base64,front_photo_data",
                "aadhaarBackImage": "data:image/jpeg;base64,back_photo_data",
                "paymentProofImage": "data:image/jpeg;base64,receipt_data",
                "requestedRent": "6500.00",
            },
            format="json",
        )
        assert res.status_code == status.HTTP_201_CREATED, res.json()
        req_data = res.json()["data"]
        req_id = req_data["id"]
        assert req_data["category"] == "Existing Tenant"
        assert req_data["floor"] == "1"
        assert req_data["roomNumber"] == "101"
        assert req_data["bedNumber"] == "2"
        assert req_data["checkInDate"] == past_check_in
        assert req_data["aadhaarNumber"] == "987654321098"
        assert req_data["aadhaarFrontImage"] == "data:image/jpeg;base64,front_photo_data"
        assert req_data["aadhaarBackImage"] == "data:image/jpeg;base64,back_photo_data"
        assert req_data["paymentProofImage"] == "data:image/jpeg;base64,receipt_data"

        # Owner fetches requests and finds existing resident request
        owner_list = owner_client.get("/api/v1/owners/joining-requests/")
        assert owner_list.status_code == status.HTTP_200_OK
        data_payload = owner_list.json()["data"]
        results = data_payload if isinstance(data_payload, list) else data_payload.get("results", [])
        matching = [r for r in results if r["id"] == req_id]
        assert len(matching) == 1
        item = matching[0]
        assert item["category"] == "Existing Tenant"
        assert item["aadhaarBackImage"] == "data:image/jpeg;base64,back_photo_data"

        # Owner approves ID proof (Step 1 of verification)
        approval_res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{req_id}/id-proof/",
            {"status": "Approved", "adminNote": "Verified Aadhaar Front & Back and Payment Proof."},
            format="json",
        )
        assert approval_res.status_code == status.HTTP_200_OK
        assert approval_res.json()["data"]["idProofStatus"] == "Approved"
        assert approval_res.json()["data"]["paymentStatus"] == "Fully Paid"

        # Owner approves joining request status (Step 2: Allot Room)
        status_res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{req_id}/status/",
            {"status": "Approved", "adminNote": "Room allotted directly for existing resident."},
            format="json",
        )
        assert status_res.status_code == status.HTTP_200_OK
        req_updated = status_res.json()["data"]
        assert req_updated["status"] == "Approved"
        assert req_updated["paymentStatus"] == "Fully Paid"
        assert req_updated["idProofStatus"] == "Approved"

        # Tenant checks profile -> stay details are automatically synced without move-in payment
        tenant_me = tenant_client.get("/api/v1/tenants/me")
        assert tenant_me.status_code == status.HTTP_200_OK
        t_data = tenant_me.json()["data"]
        assert t_data["currentRoom"] == "101"
        assert t_data["currentBed"] == "2"
        assert t_data["isVerified"] is True

    def test_tenant_me_stay_retrieves_all_hostel_and_room_details(self, test_setup):
        """
        Verify that GET /api/v1/tenants/me/stay returns 100% complete details for "My Stay":
        - Hostel name & image (coverImage / propertyImage)
        - Floor, room number, bed number
        - Monthly rent, check-in date
        - Security deposit, AC extra charge
        - Facilities & amenities list
        - Warden name & contact number
        - Location / address
        """
        tenant_client = make_client_for_user(test_setup["tenant_user"], User.Role.TENANT)
        owner_client = make_client_for_user(test_setup["owner1_user"], User.Role.OWNER)
        property_obj = test_setup["prop1"]

        # 1. Initially without approved stay
        initial_stay_res = tenant_client.get("/api/v1/tenants/me/stay/")
        assert initial_stay_res.status_code == status.HTTP_200_OK
        assert initial_stay_res.json()["data"]["hasActiveStay"] is False

        # 2. Tenant submits joining request
        check_in = (date.today() + timedelta(days=2)).strftime("%Y-%m-%d")
        sub_res = tenant_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(property_obj.id),
                "checkInDate": check_in,
                "roomAcType": "AC",
                "sharing": "2 Sharing",
                "monthlyRent": 8500,
                "category": "New Tenant Joining",
            },
            format="json",
        )
        assert sub_res.status_code == status.HTTP_201_CREATED
        req_id = sub_res.json()["data"]["id"]

        # 3. Owner approves request and allots floor, room, and bed
        approve_res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{req_id}/status/",
            {
                "status": "Approved",
                "floor": "2nd Floor",
                "roomNumber": "204",
                "bedNumber": "Bed-A",
                "adminNote": "Approved and bed allotted.",
            },
            format="json",
        )
        assert approve_res.status_code == status.HTTP_200_OK

        # 4. Tenant uploads ID proof & Owner reviews ID proof
        id_res = tenant_client.post(
            f"/api/v1/tenants/joining-requests/{req_id}/id-proof/",
            {
                "aadhaarNumber": "123456789012",
                "aadhaarFrontImage": "https://example.com/front.jpg",
                "aadhaarBackImage": "https://example.com/back.jpg",
            },
            format="json",
        )
        assert id_res.status_code == status.HTTP_200_OK

        review_res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{req_id}/id-proof/",
            {
                "status": "Approved",
                "adminNote": "ID verified successfully.",
            },
            format="json",
        )
        assert review_res.status_code == status.HTTP_200_OK

        # 5. Tenant completes move-in payment
        pay_res = tenant_client.post(
            f"/api/v1/tenants/joining-requests/{req_id}/pay/",
            {
                "paymentType": "Full",
                "paidAmount": 7500,
                "transactionId": "TXN_MYSTAY_VERIFY_999",
                "paymentProofImage": "https://example.com/receipt.jpg",
            },
            format="json",
        )
        assert pay_res.status_code == status.HTTP_200_OK
        assert pay_res.json()["data"]["paymentStatus"] == "Fully Paid"

        # 6. Query /api/v1/tenants/me/stay/
        stay_res = tenant_client.get("/api/v1/tenants/me/stay/")
        assert stay_res.status_code == status.HTTP_200_OK
        stay_json = stay_res.json()["data"]

        assert stay_json["hasActiveStay"] is True
        stay = stay_json["stay"]

        # Verify all hostel information fields
        assert stay["propertyName"] == property_obj.name
        assert stay["propertyImage"] == property_obj.cover_image
        assert stay["coverImage"] == property_obj.cover_image
        assert stay["image"] == property_obj.cover_image
        assert stay["floor"] == "2nd Floor"
        assert stay["roomNumber"] == "204"
        assert stay["bedNumber"] == "Bed-A"
        assert float(stay["monthlyRent"]) == 7500.0
        assert stay["checkInDate"] == check_in
        assert float(stay["securityDeposit"]) == float(property_obj.security_deposit)
        assert float(stay["acExtraCharge"]) == float(property_obj.ac_extra_charge)
        assert stay["facilities"] == property_obj.facilities
        assert stay["wardenName"] == test_setup["owner1"].full_name
        assert stay["wardenPhone"] == test_setup["owner1"].mobile_number
        assert stay["ownerMobile"] == test_setup["owner1"].mobile_number
        assert stay["address"] == property_obj.location_name
        assert stay["stayType"] == "Hostel"
        assert stay["stayCategory"] == property_obj.stay_category

    def test_room_allotment_lifecycle_for_new_and_existing_tenants(self, test_setup):
        """
        Verify room allotment lifecycle:
        1. New Tenant: Owner allots room/bed before payment -> Stay active with allotted room,
           incomplete payment status, and due date matching check-in date -> Tenant pays remaining -> Full Paid.
        2. Existing Tenant: Submits claim residency with room/bed -> Owner approves -> Allotted room
           synced immediately to tenant profile and stay view with Fully Paid status.
        """
        tenant_client = make_client_for_user(test_setup["tenant_user"], User.Role.TENANT)
        owner_client = make_client_for_user(test_setup["owner1_user"], User.Role.OWNER)
        property_obj = test_setup["prop1"]

        # --- Part 1: New Tenant Room Allotment Before Move-in Payment ---
        check_in_new = (date.today() + timedelta(days=5)).strftime("%Y-%m-%d")
        new_req_res = tenant_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(property_obj.id),
                "checkInDate": check_in_new,
                "roomAcType": "Non-AC",
                "sharing": "2 Sharing",
                "monthlyRent": 7000,
                "category": "New Tenant Joining",
            },
            format="json",
        )
        assert new_req_res.status_code == status.HTTP_201_CREATED
        new_req_id = new_req_res.json()["data"]["id"]

        # Owner approves and allots Floor: "1st Floor", Room: "105", Bed: "Bed-2"
        allot_res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{new_req_id}/status/",
            {
                "status": "Approved",
                "floor": "1st Floor",
                "roomNumber": "105",
                "bedNumber": "Bed-2",
                "adminNote": "Room allotted before payment completion.",
            },
            format="json",
        )
        assert allot_res.status_code == status.HTTP_200_OK
        allot_data = allot_res.json()["data"]
        assert allot_data["floor"] == "1st Floor"
        assert allot_data["roomNumber"] == "105"
        assert allot_data["bedNumber"] == "Bed-2"
        assert allot_data["paymentStatus"] == "Pending"

        # Tenant checks My Stay -> Active stay returned with allotted room and pending payment
        stay_res = tenant_client.get("/api/v1/tenants/me/stay/")
        assert stay_res.status_code == status.HTTP_200_OK
        stay_data = stay_res.json()["data"]
        assert stay_data["hasActiveStay"] is True
        assert stay_data["stay"]["roomNumber"] == "105"
        assert stay_data["stay"]["floor"] == "1st Floor"
        assert stay_data["stay"]["bedNumber"] == "Bed-2"
        assert stay_data["stay"]["paymentStatus"] == "Pending"
        assert float(stay_data["stay"]["remainingAmount"]) == 6000.0

        # Tenant submits ID proof and owner approves ID proof
        id_res = tenant_client.post(
            f"/api/v1/tenants/joining-requests/{new_req_id}/id-proof/",
            {
                "aadhaarNumber": "112233445566",
                "aadhaarFrontImage": "https://example.com/id_f.jpg",
                "aadhaarBackImage": "https://example.com/id_b.jpg",
            },
            format="json",
        )
        assert id_res.status_code == status.HTTP_200_OK
        owner_client.patch(
            f"/api/v1/owners/joining-requests/{new_req_id}/id-proof/",
            {"status": "Approved", "adminNote": "ID proof approved."},
            format="json",
        )

        # Tenant completes payment
        pay_res = tenant_client.post(
            f"/api/v1/tenants/joining-requests/{new_req_id}/pay/",
            {
                "paymentType": "Full",
                "paidAmount": 6000,
                "transactionId": "TXN_NEW_TENANT_ALLOT_123",
            },
            format="json",
        )
        assert pay_res.status_code == status.HTTP_200_OK
        assert pay_res.json()["data"]["paymentStatus"] == "Fully Paid"

        # My stay now reflects Fully Paid with room details intact
        stay_res2 = tenant_client.get("/api/v1/tenants/me/stay/")
        assert stay_res2.status_code == status.HTTP_200_OK
        assert stay_res2.json()["data"]["stay"]["paymentStatus"] == "Fully Paid"
        assert stay_res2.json()["data"]["stay"]["roomNumber"] == "105"
        assert stay_res2.json()["data"]["stay"]["bedNumber"] == "Bed-2"

        # --- Part 2: Existing Resident Room Allotment ---
        # Create a new tenant user for existing resident
        exist_user = User.objects.create_user(
            mobile="+919444444444",
            password="Password123!",
            role=User.Role.TENANT,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        exist_tenant = Tenant.objects.create(
            user=exist_user,
            mobile_number=exist_user.mobile,
            full_name="Kavita Reddy (Existing)",
        )
        exist_client = make_client_for_user(exist_user, User.Role.TENANT)

        past_date = str(date.today() - timedelta(days=60))
        exist_req_res = exist_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(property_obj.id),
                "category": "Existing Resident",
                "checkInDate": past_date,
                "roomAcType": "Non-AC",
                "sharing": "1 Sharing",
                "requestedRent": "5500.00",
                "floor": "3rd Floor",
                "roomNumber": "302",
                "bedNumber": "Bed-1",
            },
            format="json",
        )
        assert exist_req_res.status_code == status.HTTP_201_CREATED
        exist_req_id = exist_req_res.json()["data"]["id"]

        # Owner approves existing resident request
        exist_approve_res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{exist_req_id}/status/",
            {
                "status": "Approved",
                "adminNote": "Existing resident verified and approved.",
            },
            format="json",
        )
        assert exist_approve_res.status_code == status.HTTP_200_OK
        exist_approve_data = exist_approve_res.json()["data"]
        assert exist_approve_data["status"] == "Approved"
        assert exist_approve_data["paymentStatus"] == "Fully Paid"
        assert exist_approve_data["roomNumber"] == "302"
        assert exist_approve_data["bedNumber"] == "Bed-1"
        assert exist_approve_data["floor"] == "3rd Floor"

        # Existing tenant queries My Stay
        exist_stay_res = exist_client.get("/api/v1/tenants/me/stay/")
        assert exist_stay_res.status_code == status.HTTP_200_OK
        exist_stay = exist_stay_res.json()["data"]["stay"]
        assert exist_stay["roomNumber"] == "302"
        assert exist_stay["floor"] == "3rd Floor"
        assert exist_stay["bedNumber"] == "Bed-1"
        assert exist_stay["paymentStatus"] == "Fully Paid"
        assert float(exist_stay["remainingAmount"]) == 0.0
        assert exist_stay["checkInDate"] == past_date

    def test_ac_room_type_preserved_without_ac_extra_charge_and_on_allotment(self, test_setup):
        """
        Regression test:
        1. Property with ac_extra_charge=0 and AC configured on BuildingRoom keeps roomAcType='AC'.
        2. Allotting an AC room preserves/syncs roomAcType='AC'.
        3. Existing Resident claiming an AC room without sending roomAcType resolves 'AC'.
        """
        owner1 = test_setup["owner1"]
        owner_client = test_setup["owner1_client"]
        tenant_client = test_setup["tenant_client"]

        ac_prop = Property.objects.create(
            property_code="PRP-AC-ONLY-ROOM",
            owner=owner1,
            name="Cool Breeze Hostel",
            stay_type="Hostel",
            property_type=Property.PropertyType.HOSTEL,
            status=Property.Status.ACTIVE,
            basic_rent=Decimal("6000.00"),
            ac_extra_charge=Decimal("0.00"),
            facilities=["WiFi"],
        )
        floor2 = BuildingFloor.objects.create(property=ac_prop, name="Floor 2", floor_number=2)
        BuildingRoom.objects.create(
            floor=floor2,
            number="201",
            sharing="2 Sharing",
            bed_count=2,
            ac_type=BuildingRoom.ACType.AC,
            is_ac=True,
            rent=Decimal("8200.00"),
        )

        check_in = (date.today() + timedelta(days=3)).strftime("%Y-%m-%d")
        sub_res = tenant_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(ac_prop.id),
                "checkInDate": check_in,
                "roomAcType": "AC",
                "isAc": True,
                "sharing": "2 Sharing",
                "monthlyRent": 8200,
            },
            format="json",
        )
        assert sub_res.status_code == status.HTTP_201_CREATED
        assert sub_res.json()["data"]["roomAcType"] == "AC"
        req_id = sub_res.json()["data"]["id"]

        allot_res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{req_id}/status/",
            {
                "status": "Approved",
                "floor": "Floor 2",
                "roomNumber": "201",
                "bedNumber": "Bed-1",
            },
            format="json",
        )
        assert allot_res.status_code == status.HTTP_200_OK
        assert allot_res.json()["data"]["roomAcType"] == "AC"

        exist_user = User.objects.create_user(
            mobile="+919555555555",
            password="Password123!",
            role=User.Role.TENANT,
            is_mobile_verified=True,
            status=User.Status.ACTIVE,
        )
        Tenant.objects.create(
            user=exist_user,
            mobile_number=exist_user.mobile,
            full_name="Existing AC Resident",
        )
        exist_client = make_client_for_user(exist_user, User.Role.TENANT)
        exist_res = exist_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(ac_prop.id),
                "category": "Existing Tenant",
                "checkInDate": str(date.today() - timedelta(days=10)),
                "sharing": "2 Sharing",
                "requestedRent": "8200.00",
                "floor": "Floor 2",
                "roomNumber": "201",
                "bedNumber": "Bed 2",
            },
            format="json",
        )
        assert exist_res.status_code == status.HTTP_201_CREATED
        assert exist_res.json()["data"]["roomAcType"] == "AC"

    def test_owner_allotment_syncs_sharing_ac_and_rent_when_different_room_allotted(self, test_setup):
        """
        Verify that when owner allots a room different from the tenant's original request
        before move-in payment, roomAcType, sharing, and monthlyRent sync to the allotted room.
        """
        owner_client = test_setup["owner1_client"]
        tenant_client = test_setup["tenant_client"]
        property_obj = test_setup["prop1"]  # Room 101: 2 Sharing, AC, 7500; Room 102: 1 Sharing, Non-AC, 9000

        check_in = (date.today() + timedelta(days=4)).strftime("%Y-%m-%d")
        sub_res = tenant_client.post(
            "/api/v1/tenants/joining-requests/",
            {
                "propertyId": str(property_obj.id),
                "checkInDate": check_in,
                "roomAcType": "Non-AC",
                "sharing": "1 Sharing",
                "monthlyRent": 9000,
            },
            format="json",
        )
        assert sub_res.status_code == status.HTTP_201_CREATED
        req_id = sub_res.json()["data"]["id"]

        allot_res = owner_client.patch(
            f"/api/v1/owners/joining-requests/{req_id}/status/",
            {
                "status": "Approved",
                "floor": "Floor 1",
                "roomNumber": "101",
                "bedNumber": "Bed 2",
            },
            format="json",
        )
        assert allot_res.status_code == status.HTTP_200_OK
        allotted = allot_res.json()["data"]
        assert allotted["roomNumber"] == "101"
        assert allotted["bedNumber"] == "Bed 2"
        assert allotted["roomAcType"] == "AC"
        assert allotted["sharing"] == "2 Sharing"
        assert float(allotted["monthlyRent"]) == 7500.0

        stay_res = tenant_client.get("/api/v1/tenants/me/stay/")
        assert stay_res.status_code == status.HTTP_200_OK
        stay_data = stay_res.json()["data"]["stay"]
        assert stay_data["roomNumber"] == "101"
        assert stay_data["roomAcType"] == "AC"
        assert stay_data["sharing"] == "2 Sharing"






