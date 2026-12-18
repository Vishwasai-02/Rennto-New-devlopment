import { Alert } from 'react-native';
import type { StayRequestItem } from './TenantRequestHistoryScreen';
import {
  formatFloorLabel,
  formatRoomLabel,
  formatBedLabel,
  formatAllotmentStatus,
  normalizeAcLabel,
  parseNumericRent,
} from '../HostelDetailsScreen/allottedRoomUtils';

export function isHostelBookingType(item: StayRequestItem): boolean {
  return (
    item.type === 'Joining Request' ||
    (item as any).type === 'Hostel Booking' ||
    item.type === 'Existing Resident' ||
    item.type === 'Existing Tenant'
  );
}

export function getRequestTypeLabel(
  item: StayRequestItem,
  t: (key: string) => string
): string {
  if (isHostelBookingType(item)) {
    return t('hostel_booking') || 'Hostel Booking';
  }
  if (item.type === 'Vacate') {
    return t('vacate') || 'Vacate';
  }
  return t('hostel_change') || 'Hostel Change';
}

export function getRequestStatusLabel(
  status: StayRequestItem['status'],
  t: (key: string) => string
): string {
  if (status === 'Approved') return t('approved') || 'Approved';
  if (status === 'Rejected') return t('rejected') || 'Rejected';
  if (status === 'Withdrawn') return 'Withdrawn';
  if (status === 'Under Review') return t('under_review') || 'Under Review';
  return t('pending') || 'Awaiting Approval';
}

export function isExistingTenantRequest(item: StayRequestItem): boolean {
  return (
    item.category === 'Existing Tenant' ||
    item.category === 'Existing Resident' ||
    item.type === 'Existing Tenant' ||
    item.type === 'Existing Resident' ||
    String(item.category || '').toLowerCase().includes('existing') ||
    String(item.type || '').toLowerCase().includes('existing')
  );
}

export function getChipIcon(text: string): string {
  const lower = text.toLowerCase();
  if (lower.includes('sharing')) return 'people-outline';
  if (lower.includes('ac') || lower.includes('air')) return 'snow-outline';
  if (lower.includes('check-in') || lower.includes('date')) return 'calendar-outline';
  if (lower.includes('room') || lower.includes('bed') || lower.includes('floor')) return 'bed-outline';
  return 'checkmark-circle-outline';
}

interface ShowRoomAllottedAlertParams {
  item: StayRequestItem;
  isExistingItem: boolean;
  onPayMoveIn: (item: StayRequestItem) => void;
  navigation: any;
}

export function showRoomAllottedAlert({
  item,
  isExistingItem,
  onPayMoveIn,
  navigation,
}: ShowRoomAllottedAlertParams): void {
  const resolvedFloor = formatFloorLabel(
    item.floor || item.rawRequest?.floor || item.rawRequest?.currentFloor
  );
  const resolvedRoom = formatRoomLabel(
    item.roomNumber || item.rawRequest?.roomNumber || item.rawRequest?.currentRoom
  );
  const resolvedBed = formatBedLabel(
    item.bedNumber || item.rawRequest?.bedNumber || item.rawRequest?.currentBed
  );
  const resolvedSharing = item.sharing || item.rawRequest?.sharing || 'N/A';
  const resolvedAc = normalizeAcLabel(
    item.roomAcType || item.rawRequest?.roomAcType || item.rawRequest?.room_ac_type,
    Boolean(item.rawRequest?.isAc)
  );
  const resolvedRent = parseNumericRent(item.monthlyRent ?? item.rawRequest?.monthlyRent);
  const isPaidItem =
    item.paymentStatus === 'Fully Paid' || item.paymentStatus === 'Advance Paid';
  const statusText = formatAllotmentStatus(item.paymentStatus, item.category || item.type);

  const buttons: any[] = [{ text: 'Close', style: 'cancel' }];
  if (!isPaidItem && !isExistingItem) {
    buttons.push({
      text: 'Pay to Move In 💳',
      onPress: () => onPayMoveIn(item),
    });
  }
  buttons.push({
    text: 'Open My Stay 🏠',
    onPress: () => {
      if (navigation?.navigate) {
        try {
          navigation.navigate('Stay');
        } catch {
          navigation.navigate('TenantStay');
        }
      }
    },
  });

  Alert.alert(
    'Room Allotted by Owner! 🏠',
    `Congratulations! Your room has been allotted by the owner.\n\n` +
      `• Property: ${item.propertyName}\n` +
      `• Floor: ${resolvedFloor}\n` +
      `• Room: ${resolvedRoom}\n` +
      `• Bed: ${resolvedBed}\n` +
      `• Sharing: ${resolvedSharing}\n` +
      `• Room Type: ${resolvedAc}\n` +
      (resolvedRent > 0 ? `• Rent: ₹${resolvedRent.toLocaleString('en-IN')}/mo\n` : '') +
      `• Status: ${statusText}\n\n` +
      `Tap below to open your complete stay details in the My Stay tab.`,
    buttons
  );
}
