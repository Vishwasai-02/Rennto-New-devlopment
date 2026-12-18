import React from 'react';
import { View, Text, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  formatFloorLabel,
  formatRoomLabel,
  formatBedLabel,
  formatSharingLabel,
  normalizeAcLabel,
} from '../../home/HostelDetailsScreen/allottedRoomUtils';
import {
  localizeFloorText,
  localizeRoomText,
  localizeBedText,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';

export interface AdvanceStayViewProps {
  advanceStayRequest: any;
  t: (key: string, params?: Record<string, string | number>) => string;
  onPayRemaining: (req: any, remaining: number, monthlyRent: number) => void;
}

export const AdvanceStayView: React.FC<AdvanceStayViewProps> = ({
  advanceStayRequest,
  t,
  onPayRemaining,
}) => {
  const rentNum =
    parseFloat(String(advanceStayRequest.monthlyRent || '0').replace(/[^0-9.]/g, '')) || 0;
  const paidAmountNum =
    parseFloat(String(advanceStayRequest.paidAmount || '0').replace(/[^0-9.]/g, '')) || 0;
  const remainingBalance = Math.max(0, rentNum - paidAmountNum);

  return (
    <View style={{ paddingBottom: 24 }}>
      {/* 1. Alert Banner */}
      <View
        style={{
          backgroundColor: '#ECFDF5',
          borderWidth: 1,
          borderColor: '#A7F3D0',
          borderRadius: 16,
          padding: 16,
          marginBottom: 16,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 }}>
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: 18,
              backgroundColor: '#10B981',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="checkmark-done" size={20} color="#FFFFFF" />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: '#065F46' }}>
              {t('room_reserved_with_advance') || 'Room Reserved with Advance'} ✅
            </Text>
            <Text style={{ fontSize: 12, fontWeight: '600', color: '#047857' }}>
              {t('waiting_full_payment') || 'Waiting for Full Payment to Activate Stay'}
            </Text>
          </View>
        </View>
        <Text style={{ fontSize: 13, color: '#047857', lineHeight: 19 }}>
          {t('room_reserved_desc') ||
            'Your room is reserved with advance payment! Complete your remaining payment to officially activate your resident stay, obtain your room keys, and unlock all property facilities.'}
        </Text>
      </View>

      {/* 2. Property Reservation Summary Card */}
      <View
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: 20,
          padding: 18,
          borderWidth: 1,
          borderColor: '#E2E8F0',
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.06,
          shadowRadius: 10,
          elevation: 3,
          marginBottom: 16,
        }}
      >
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'flex-start',
            marginBottom: 14,
          }}
        >
          <View style={{ flex: 1, marginRight: 12 }}>
            <Text style={{ fontSize: 18, fontWeight: '800', color: '#0F172A', marginBottom: 4 }}>
              {advanceStayRequest.propertyName || t('hostel_booking')}
            </Text>
            <Text style={{ fontSize: 13, color: '#64748B', fontWeight: '500' }}>
              {(advanceStayRequest.sharing || advanceStayRequest.currentSharing)
                ? localizeSharingText(formatSharingLabel(advanceStayRequest.sharing || advanceStayRequest.currentSharing), t)
                : t('sharing_na')} • {localizeSharingText(normalizeAcLabel(advanceStayRequest.roomAcType || advanceStayRequest.room_ac_type, Boolean(advanceStayRequest.isAc)), t)}
            </Text>
          </View>
          <View
            style={{
              backgroundColor: '#EDE9FE',
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 10,
            }}
          >
            <Text style={{ fontSize: 11, fontWeight: '700', color: '#6D28D9' }}>
              {t('check_in_date')}: {advanceStayRequest.checkInDate || t('immediate')}
            </Text>
          </View>
        </View>

        {/* Allotted Room & Bed Preview (if owner has assigned space) */}
        {(advanceStayRequest.roomNumber ||
          advanceStayRequest.bedNumber ||
          advanceStayRequest.currentRoom) && (
          <View
            style={{
              backgroundColor: '#F0FDF4',
              borderWidth: 1,
              borderColor: '#BBF7D0',
              borderRadius: 12,
              padding: 12,
              marginBottom: 14,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 }}>
              <Ionicons name="checkmark-circle" size={15} color="#16A34A" />
              <Text style={{ fontSize: 13, fontWeight: '800', color: '#15803D' }}>
                {t('owner_allotted_space')}
              </Text>
            </View>
            <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#166534' }}>
              {(advanceStayRequest.floor || advanceStayRequest.currentFloor)
                ? `${localizeFloorText(formatFloorLabel(advanceStayRequest.floor || advanceStayRequest.currentFloor), t)} • `
                : ''}
              {(advanceStayRequest.roomNumber || advanceStayRequest.currentRoom)
                ? localizeRoomText(formatRoomLabel(advanceStayRequest.roomNumber || advanceStayRequest.currentRoom), t)
                : ''}
              {(advanceStayRequest.roomNumber || advanceStayRequest.currentRoom) &&
              (advanceStayRequest.bedNumber || advanceStayRequest.currentBed)
                ? ' • '
                : ''}
              {(advanceStayRequest.bedNumber || advanceStayRequest.currentBed)
                ? localizeBedText(formatBedLabel(advanceStayRequest.bedNumber || advanceStayRequest.currentBed), t)
                : ''}
            </Text>
          </View>
        )}

        {/* Payment Breakdown Box */}
        <View
          style={{
            backgroundColor: '#F8FAFC',
            borderRadius: 14,
            padding: 14,
            borderWidth: 1,
            borderColor: '#E2E8F0',
            marginBottom: 16,
          }}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ fontSize: 13, color: '#64748B' }}>
              {t('total_monthly_rent') || t('monthly_rent') || 'Total Monthly Rent'}
            </Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>
              ₹{rentNum.toLocaleString('en-IN')}
            </Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 }}>
            <Text style={{ fontSize: 13, color: '#059669', fontWeight: '600' }}>
              {t('advance_token_paid') || 'Advance Token Paid'}
            </Text>
            <Text style={{ fontSize: 14, fontWeight: '700', color: '#059669' }}>
              - ₹{paidAmountNum.toLocaleString('en-IN')} ✅
            </Text>
          </View>
          <View style={{ height: 1, backgroundColor: '#E2E8F0', marginVertical: 6 }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text style={{ fontSize: 14, fontWeight: '800', color: '#D97706' }}>
              {t('remaining_balance_due') || t('remaining_balance') || 'Remaining Balance Due'}
            </Text>
            <Text style={{ fontSize: 16, fontWeight: '900', color: '#D97706' }}>
              ₹{remainingBalance.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Pay Remaining Button */}
        <TouchableOpacity
          style={{
            backgroundColor: '#7C3AED',
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 8,
            paddingVertical: 15,
            borderRadius: 14,
            shadowColor: '#7C3AED',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.3,
            shadowRadius: 8,
            elevation: 4,
          }}
          onPress={() => onPayRemaining(advanceStayRequest, remainingBalance, rentNum)}
          activeOpacity={0.88}
        >
          <Ionicons name="card-outline" size={18} color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 15, fontWeight: '800' }}>
            {t('pay_remaining_to_activate') || 'Pay Remaining'} • ₹
            {remainingBalance.toLocaleString('en-IN')}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Owner contact card */}
      {advanceStayRequest.phone && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FFFFFF',
            borderRadius: 16,
            padding: 14,
            borderWidth: 1,
            borderColor: '#E2E8F0',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: '#EDE9FE',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="person" size={16} color="#6D28D9" />
            </View>
            <View>
              <Text style={{ fontSize: 13, fontWeight: '700', color: '#0F172A' }}>
                {t('owner')}: {advanceStayRequest.ownerName || t('property_caretaker_label')}
              </Text>
              <Text style={{ fontSize: 11, color: '#64748B' }}>
                {t('contact_for_check_in') || 'Contact for check-in queries'}
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={{
              backgroundColor: '#25D366',
              width: 36,
              height: 36,
              borderRadius: 18,
              alignItems: 'center',
              justifyContent: 'center',
            }}
            onPress={() => {
              const cleanPhone = String(advanceStayRequest.phone).replace(/\D/g, '');
              Linking.openURL(
                `whatsapp://send?phone=${cleanPhone}&text=Hi, I have paid advance for ${advanceStayRequest.propertyName}.`
              );
            }}
            activeOpacity={0.8}
          >
            <Ionicons name="logo-whatsapp" size={18} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};
