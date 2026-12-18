import { propertyApi } from '../../../../../services/api/propertyApi';
import { getCachedPropertyList } from '../../home/TenantHomeScreen/propertyMapper';
import {
  resolveBookedOrAllottedDetails,
  formatSharingLabel,
  formatFloorLabel,
  formatRoomLabel,
  formatBedLabel,
  normalizeAcLabel,
} from '../../home/HostelDetailsScreen/allottedRoomUtils';
import { extractPropertyFloors } from '../../home/HostelDetailsScreen/hostel.data';
import { calculateDueDateFromCheckIn } from './stayDateUtils';

export async function enrichStayCandidateWithProperty(
  candidate: any,
  propertyCache: Record<string, any>
): Promise<any> {
  if (!candidate) return candidate;

  const propIds = [
    candidate.propertyId,
    candidate.propertyCode,
    candidate.rawRequest?.propertyId,
  ]
    .filter(Boolean)
    .map((val) => String(val).trim());
  const propTitle = String(
    candidate.propertyName || candidate.propertyTitle || ''
  )
    .trim()
    .toLowerCase();

  let matchedProp: any = null;
  for (const pid of propIds) {
    if (propertyCache[pid]) {
      matchedProp = propertyCache[pid];
      break;
    }
  }

  if (!matchedProp) {
    const cachedList = getCachedPropertyList();
    matchedProp = cachedList.find(
      (p: any) =>
        propIds.includes(String(p?.id || '').trim()) ||
        propIds.includes(String(p?.propertyCode || '').trim()) ||
        propIds.includes(String(p?.raw?.id || '').trim()) ||
        (propTitle && String(p?.title || p?.name || '').trim().toLowerCase() === propTitle)
    );
  }

  const primaryPropId = propIds[0];
  const hasFloors = extractPropertyFloors(matchedProp).length > 0;
  const hasRoomRef = Boolean(
    candidate.roomNumber || candidate.currentRoom || candidate.bedNumber || candidate.currentBed
  );
  if (primaryPropId && !propertyCache[primaryPropId] && (hasRoomRef || !candidate.sharing) && !hasFloors) {
    try {
      const res = await propertyApi.detail(primaryPropId);
      const backendData = res?.data?.data || res?.data;
      if (backendData) {
        propertyCache[primaryPropId] = backendData;
        matchedProp = backendData;
      }
    } catch {
      // Fallback gracefully to serializer/candidate fields
    }
  }

  const booked = resolveBookedOrAllottedDetails(matchedProp, candidate);
  const resolvedSharing = formatSharingLabel(
    booked?.sharing || candidate.sharing || candidate.currentSharing || ''
  );

  return {
    ...candidate,
    sharing: resolvedSharing || candidate.sharing || '',
    roomAcType:
      booked?.roomAcType ||
      normalizeAcLabel(candidate.roomAcType || candidate.room_ac_type, Boolean(candidate.isAc)),
    floor: booked?.floor || candidate.floor || candidate.currentFloor || '',
    roomNumber: booked?.roomNumber || candidate.roomNumber || candidate.currentRoom || '',
    bedNumber: booked?.bedNumber || candidate.bedNumber || candidate.currentBed || '',
    monthlyRent: booked?.monthlyRent || candidate.monthlyRent,
  };
}

export function mapActiveStayDetails(candidate: any): any {
  const rentNum =
    parseFloat(String(candidate.monthlyRent || '0').replace(/[^0-9.]/g, '')) || 0;
  const paidNum =
    parseFloat(String(candidate.paidAmount || '0').replace(/[^0-9.]/g, '')) || 0;
  const remainingNum = Math.max(0, rentNum - paidNum);

  const isExisting =
    candidate.category === 'Existing Tenant' ||
    candidate.type === 'Existing Tenant' ||
    candidate.category === 'Existing Resident' ||
    candidate.type === 'Existing Resident';
  const isPaidInFull =
    candidate.paymentStatus === 'Fully Paid' ||
    (remainingNum === 0 && paidNum > 0) ||
    isExisting;

  const resolvedRoom = candidate.roomNumber || candidate.currentRoom;
  const resolvedFloor = candidate.floor || candidate.currentFloor;
  const resolvedBed = candidate.bedNumber || candidate.currentBed;

  const checkInDateVal = candidate.checkInDate || 'Immediate';
  const { dueDateFormatted } = calculateDueDateFromCheckIn(checkInDateVal, isPaidInFull);

  return {
    hostelName: candidate.propertyName || candidate.propertyTitle || 'My Hostel Stay',
    title: candidate.propertyName || candidate.propertyTitle || 'My Hostel Stay',
    image: candidate.propertyImage || candidate.coverImage || candidate.image || null,
    coverImage: candidate.coverImage || candidate.propertyImage || null,
    galleryImages: candidate.galleryImages || [],
    stayCategory: candidate.stayCategory || candidate.stayType || 'Hostel',
    facilities: Array.isArray(candidate.facilities) ? candidate.facilities : [],
    address: candidate.address || candidate.location || candidate.propertyAddress || '',
    location: candidate.location || candidate.address || '',
    city: candidate.city || '',
    state: candidate.state || '',
    postalCode: candidate.postalCode || '',
    roomNumber: resolvedRoom ? formatRoomLabel(resolvedRoom) : '',
    floor: resolvedFloor ? formatFloorLabel(resolvedFloor) : '',
    bedNumber: resolvedBed ? formatBedLabel(resolvedBed) : '',
    sharingType: formatSharingLabel(candidate.sharing || candidate.currentSharing),
    roomAcType: normalizeAcLabel(
      candidate.roomAcType || candidate.room_ac_type,
      Boolean(candidate.isAc)
    ),
    checkInDate: checkInDateVal,
    tenancyDuration: isExisting ? 'Active Residency' : '',
    securityDeposit: candidate.securityDeposit ? `₹${candidate.securityDeposit}` : '',
    acExtraCharge: candidate.acExtraCharge || 0,
    noticePeriod: '30 Days Notice',
    wardenName: candidate.wardenName || candidate.ownerName || 'Property Caretaker',
    wardenPhone: candidate.wardenPhone || candidate.ownerMobile || candidate.phone || '',
    monthlyRent: rentNum,
    payment: {
      monthlyRent: rentNum,
      dueDate: dueDateFormatted,
      dueDays: isPaidInFull
        ? 'Paid for current cycle'
        : paidNum > 0
          ? `₹${remainingNum.toLocaleString('en-IN')} Pending`
          : 'Payment Incomplete',
      baseRent: rentNum,
      maintenance: 0,
      isFullyPaid: isPaidInFull,
      remainingBalance: remainingNum,
      paidAmount: paidNum,
      paymentStatus: candidate.paymentStatus,
    },
    rawRequest: candidate,
  };
}

export function normalizeLocalStayDetails(localStay: any): any {
  if (!localStay) return localStay;
  const resolvedSharing = formatSharingLabel(
    localStay.sharingType || localStay.sharing || localStay.currentSharing
  );
  return {
    ...localStay,
    roomNumber: localStay.roomNumber ? formatRoomLabel(localStay.roomNumber) : '',
    floor: localStay.floor ? formatFloorLabel(localStay.floor) : '',
    bedNumber: localStay.bedNumber ? formatBedLabel(localStay.bedNumber) : '',
    sharingType: resolvedSharing,
    roomAcType: localStay.roomAcType
      ? normalizeAcLabel(localStay.roomAcType)
      : localStay.roomAcType,
  };
}
