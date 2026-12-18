import { Alert } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  TenantRequestItem,
  TenantRequestStatus,
  RequestTypeFilterTab,
} from '../../../../../context/TenantRequestsContext';
import { Floor } from '../../dashboard/domain/building.types';
import { removeTenantFromFloors } from '../../../../../context/building/floorTenantOperations';
import { saveLocalFloorsPersistence } from '../../../../../context/building/buildingSync';
import { isVacateDateReached } from '../../../../../services/api/stayRequestApi';
import { isVacateIssueItem } from '../../../../../services/api/ownerNotificationUtils';
import { localizeFloorText } from '../../../../../utils/translations/domainLabels';
import { IssueFilter } from '../domain/issues.types';
import { TenantRequestFilter } from '../components/RequestStatusCardsRow';

export const isVacateIssue = isVacateIssueItem;

export function filterOwnerIssues(
  issues: any[],
  activeIssueFilter: IssueFilter,
  issueSearchQuery: string
) {
  return issues.filter((issue: any) => {
    if (isVacateIssue(issue)) {
      return false;
    }

    if (activeIssueFilter !== 'All' && issue.status !== activeIssueFilter) {
      return false;
    }

    if (issueSearchQuery.trim()) {
      const query = issueSearchQuery.toLowerCase().trim();
      const matchesName = (issue.tenantName || '').toLowerCase().includes(query);
      const matchesTitle = (issue.title || '').toLowerCase().includes(query);
      const matchesRoom = (issue.roomNo || '').toLowerCase().includes(query);
      const matchesDesc = (issue.description || '').toLowerCase().includes(query);
      return matchesName || matchesTitle || matchesRoom || matchesDesc;
    }

    return true;
  });
}

export function computeOwnerIssueCounts(issues: any[]) {
  const nonVacate = issues.filter((issue: any) => !isVacateIssue(issue));
  const all = nonVacate.length;
  const pending = nonVacate.filter((i: any) => i.status === 'Pending').length;
  const inProgress = nonVacate.filter((i: any) => i.status === 'In Progress').length;
  const completed = nonVacate.filter((i: any) => i.status === 'Completed').length;
  return { all, pending, inProgress, completed };
}

export function filterRequestsByType(
  requests: TenantRequestItem[],
  activeTypeFilter: RequestTypeFilterTab
) {
  return requests.filter((req: any) => {
    if (activeTypeFilter === 'All Requests') {
      return true;
    }
    if (activeTypeFilter === 'New Tenant Joining') {
      return (
        req.category === 'New Tenant Joining' ||
        req.type === 'New Tenant Joining'
      );
    }
    if (activeTypeFilter === 'Existing Tenant') {
      return (
        req.category === 'Existing Tenant' ||
        [
          'Room Change',
          'Tenant Shifting',
          'Vacate Hostel',
          'Floor Change',
          'Bed Change',
        ].includes(req.type)
      );
    }
    if (activeTypeFilter === 'Room Change') {
      return (
        req.type === 'Room Change' ||
        req.type === 'Floor Change' ||
        req.type === 'Bed Change'
      );
    }
    if (activeTypeFilter === 'Tenant Shifting') {
      return req.type === 'Tenant Shifting';
    }
    if (activeTypeFilter === 'Vacate Hostel') {
      return req.type === 'Vacate Hostel' || (req.type as string) === 'Vacate';
    }
    return true;
  });
}

export function computeOwnerRequestCounts(requestsMatchingType: TenantRequestItem[]) {
  const all = requestsMatchingType.length;
  const pending = requestsMatchingType.filter((r: any) => r.status === 'Pending').length;
  const approved = requestsMatchingType.filter((r: any) => r.status === 'Approved').length;
  const rejected = requestsMatchingType.filter((r: any) => r.status === 'Rejected').length;
  return { all, pending, approved, rejected };
}

export function filterOwnerRequests(
  requestsMatchingType: TenantRequestItem[],
  activeRequestFilter: TenantRequestFilter,
  requestSearchQuery: string
) {
  return requestsMatchingType.filter((req: any) => {
    if (activeRequestFilter !== 'All' && req.status !== activeRequestFilter) {
      return false;
    }

    if (requestSearchQuery.trim()) {
      const query = requestSearchQuery.toLowerCase().trim();
      const matchesName = (req.tenantName || '').toLowerCase().includes(query);
      const matchesPhone = (req.phone || '').toLowerCase().includes(query);
      const matchesProperty = (req.propertyName || '').toLowerCase().includes(query);
      const matchesType = (req.type || '').toLowerCase().includes(query);
      const matchesCurr = `${req.currentFloor || ''} ${req.currentRoom || ''}`.toLowerCase().includes(query);
      const matchesReq = `${req.requestedFloor || ''} ${req.requestedRoom || ''}`.toLowerCase().includes(query);
      const matchesReason = (req.reason || '').toLowerCase().includes(query);
      return (
        matchesName ||
        matchesPhone ||
        matchesProperty ||
        matchesType ||
        matchesCurr ||
        matchesReq ||
        matchesReason
      );
    }

    return true;
  });
}

const isVacateRequestType = (req: TenantRequestItem): boolean =>
  req.type === 'Vacate Hostel' || (req.type as string) === 'Vacate';

const isExistingOrShiftRequest = (req: TenantRequestItem): boolean =>
  !isVacateRequestType(req) &&
  (req.category === 'Existing Tenant' ||
    req.type === 'Existing Tenant' ||
    req.type === 'Room Change' ||
    req.type === 'Tenant Shifting');

const SCHEDULED_VACATES_KEY = '@scheduled_vacate_removals';

export async function removeVacatedTenantFromFloors(
  floors: Floor[],
  setFloors: React.Dispatch<React.SetStateAction<Floor[]>>,
  req: Pick<TenantRequestItem, 'tenantName' | 'phone' | 'currentRoom'>
): Promise<boolean> {
  const cleanReqPhone = String(req.phone || '').replace(/\D/g, '').slice(-10);
  const reqNameLower = String(req.tenantName || '').trim().toLowerCase();
  const reqRoomClean = String(req.currentRoom || '').trim().toLowerCase();

  const matchingTenantIds: string[] = [];
  const deletedPhones: string[] = [];

  for (const floor of floors) {
    for (const room of floor.rooms || []) {
      const roomMatches =
        !reqRoomClean ||
        String(room.roomNo || '').trim().toLowerCase() === reqRoomClean ||
        String(room.roomNo || '').trim().toLowerCase().endsWith(reqRoomClean);
      for (const tenant of room.tenants || []) {
        const tPhone = String(tenant.phone || '').replace(/\D/g, '').slice(-10);
        const tName = String(tenant.name || '').trim().toLowerCase();
        const phoneMatch = Boolean(cleanReqPhone && tPhone && cleanReqPhone === tPhone);
        const nameMatch = Boolean(reqNameLower && tName === reqNameLower && roomMatches);
        if (phoneMatch || nameMatch) {
          matchingTenantIds.push(tenant.id);
          if (tPhone) deletedPhones.push(tPhone);
        }
      }
    }
  }

  if (matchingTenantIds.length === 0) return false;

  let updatedFloors = floors;
  for (const tid of matchingTenantIds) {
    updatedFloors = removeTenantFromFloors(updatedFloors, tid);
  }
  setFloors(updatedFloors);
  await saveLocalFloorsPersistence(updatedFloors).catch(() => {});

  try {
    const rawDeleted = await AsyncStorage.getItem('@deleted_tenant_ids');
    const deletedList: string[] = rawDeleted ? JSON.parse(rawDeleted) : [];
    for (const tid of matchingTenantIds) {
      if (!deletedList.includes(tid)) deletedList.push(tid);
    }
    for (const p of deletedPhones) {
      if (!deletedList.includes(`phone-${p}`)) deletedList.push(`phone-${p}`);
    }
    await AsyncStorage.setItem('@deleted_tenant_ids', JSON.stringify(deletedList));
  } catch {}

  return true;
}

export async function processDueScheduledVacates(
  floors: Floor[],
  setFloors: React.Dispatch<React.SetStateAction<Floor[]>>,
  requests: TenantRequestItem[]
) {
  if (!floors || floors.length === 0) return;

  try {
    const raw = await AsyncStorage.getItem(SCHEDULED_VACATES_KEY);
    const scheduled: any[] = raw ? JSON.parse(raw) : [];
    const remaining: any[] = [];
    let currentFloors = floors;
    let changed = false;

    for (const entry of scheduled) {
      if (isVacateDateReached(entry.effectiveDate)) {
        const removed = await removeVacatedTenantFromFloors(currentFloors, setFloors, entry);
        if (removed) {
          changed = true;
          currentFloors = currentFloors.map((f) => ({ ...f }));
        }
      } else {
        remaining.push(entry);
      }
    }

    if (scheduled.length !== remaining.length) {
      await AsyncStorage.setItem(SCHEDULED_VACATES_KEY, JSON.stringify(remaining));
    }

    for (const req of requests) {
      if (
        isVacateRequestType(req) &&
        req.status === 'Approved' &&
        isVacateDateReached(req.checkInDate)
      ) {
        await removeVacatedTenantFromFloors(currentFloors, setFloors, req);
      }
    }
    void changed;
  } catch {}
}

export function allotAndNotifyExistingRequest(
  req: TenantRequestItem,
  allotExistingResident: (payload: any) => void,
  t?: (key: any, params?: Record<string, string | number>) => string
) {
  if (!isExistingOrShiftRequest(req)) return;
  const tr = t || ((k: string, _p?: any) => k);

  const isShift = req.type === 'Room Change' || req.type === 'Tenant Shifting';
  const destFloor = isShift
    ? (req.requestedFloor || req.currentFloor || '')
    : (req.currentFloor || '');
  const destRoom = isShift
    ? (req.requestedRoom || req.currentRoom || '')
    : (req.currentRoom || '');
  const destBed = isShift
    ? (req.requestedBed || req.currentBed || '1')
    : (req.currentBed || '1');

  allotExistingResident({
    tenantName: req.tenantName,
    phone: req.phone,
    floor: destFloor,
    roomNumber: destRoom,
    bedNumber: destBed,
    monthlyRent: req.monthlyRent || '6500',
    checkInDate: req.checkInDate || '',
    aadhaarNumber: req.aadhaarNumber || '',
  });
  setTimeout(() => {
    const localizedFloor = localizeFloorText(destFloor || tr('floor'), tr);
    const localizedCurrFloor = localizeFloorText(req.currentFloor || tr('floor'), tr);
    Alert.alert(
      isShift ? tr('room_changed_title') : tr('room_allotted_title'),
      isShift
        ? tr('tenant_shifted_msg', {
            name: req.tenantName,
            floor: localizedFloor,
            room: destRoom,
            bed: destBed,
          })
        : tr('tenant_directly_allotted_msg', {
            name: req.tenantName,
            floor: localizedCurrFloor,
            room: req.currentRoom || '',
            bed: req.currentBed || '',
          })
    );
  }, 300);
}

export function executeConfirmRequestAction(params: {
  confirmRequest: TenantRequestItem | null;
  confirmAction: 'approve' | 'reject' | null;
  updateRequestStatus: (id: string, status: TenantRequestStatus, note?: string) => void;
  allotExistingResident: (payload: any) => void;
  floors?: Floor[];
  setFloors?: React.Dispatch<React.SetStateAction<Floor[]>>;
  t?: (key: any, params?: Record<string, string | number>) => string;
}) {
  const {
    confirmRequest,
    confirmAction,
    updateRequestStatus,
    allotExistingResident,
    floors,
    setFloors,
    t,
  } = params;
  if (!confirmRequest || !confirmAction) return;
  const tr = t || ((k: string, _p?: any) => k);

  const isApproved = confirmAction === 'approve';
  const isVacate = isVacateRequestType(confirmRequest);
  const isPaid =
    !isVacate &&
    (confirmRequest.paymentStatus === 'Fully Paid' ||
      confirmRequest.paymentStatus === 'Advance Paid' ||
      Boolean(confirmRequest.paidAmount && Number(confirmRequest.paidAmount) > 0));

  if (!isApproved && isPaid) {
    const refundAmt = confirmRequest.paidAmount || confirmRequest.monthlyRent || '';
    updateRequestStatus(
      confirmRequest.id,
      'Rejected',
      `Booking cancelled by owner. Full refund of ₹${refundAmt} initiated.`
    );
    setTimeout(() => {
      Alert.alert(
        tr('refund_initiated_title'),
        tr('owner_refund_initiated_msg', {
          name: confirmRequest.tenantName,
          amount: String(refundAmt),
        })
      );
    }, 300);
    return;
  }

  updateRequestStatus(confirmRequest.id, isApproved ? 'Approved' : 'Rejected');
  if (isApproved && isVacate) {
    const effectiveDate = confirmRequest.checkInDate || '';
    if (isVacateDateReached(effectiveDate)) {
      if (floors && setFloors) {
        removeVacatedTenantFromFloors(floors, setFloors, confirmRequest).catch(() => {});
      }
      setTimeout(() => {
        Alert.alert(
          tr('vacate_request_accepted_title'),
          confirmRequest.currentRoom
            ? tr('tenant_removed_room_msg', {
                name: confirmRequest.tenantName,
                room: confirmRequest.currentRoom,
              })
            : tr('tenant_removed_hostel_msg', { name: confirmRequest.tenantName })
        );
      }, 300);
    } else {
      AsyncStorage.getItem(SCHEDULED_VACATES_KEY)
        .then((raw) => {
          const list: any[] = raw ? JSON.parse(raw) : [];
          if (!list.some((item) => item.id === confirmRequest.id)) {
            list.push({
              id: confirmRequest.id,
              tenantName: confirmRequest.tenantName,
              phone: confirmRequest.phone,
              currentRoom: confirmRequest.currentRoom,
              effectiveDate,
            });
          }
          return AsyncStorage.setItem(SCHEDULED_VACATES_KEY, JSON.stringify(list));
        })
        .catch(() => {});
      setTimeout(() => {
        Alert.alert(
          tr('vacate_request_accepted_title'),
          tr('tenant_vacate_scheduled_msg', {
            name: confirmRequest.tenantName,
            date: effectiveDate,
          })
        );
      }, 300);
    }
    return;
  }

  if (isApproved) {
    allotAndNotifyExistingRequest(confirmRequest, allotExistingResident, t);
  }
}

export function executeUpdateStatusWithAllotment(params: {
  id: string;
  status: TenantRequestStatus;
  requests: TenantRequestItem[];
  updateRequestStatus: (id: string, status: TenantRequestStatus) => void;
  allotExistingResident: (payload: any) => void;
  t?: (key: any, params?: Record<string, string | number>) => string;
}) {
  const { id, status, requests, updateRequestStatus, allotExistingResident, t } = params;
  updateRequestStatus(id, status);
  if (status === 'Approved') {
    const targetReq = requests.find((r: any) => r.id === id);
    if (targetReq) {
      allotAndNotifyExistingRequest(targetReq, allotExistingResident, t);
    }
  }
}
