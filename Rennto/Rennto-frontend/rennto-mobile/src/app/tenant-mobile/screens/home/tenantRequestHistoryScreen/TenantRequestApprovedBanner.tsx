import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { StayRequestItem } from './TenantRequestHistoryScreen';
import {
  formatFloorLabel,
  formatRoomLabel,
  formatBedLabel,
} from '../HostelDetailsScreen/allottedRoomUtils';
import { showRoomAllottedAlert } from './tenantRequestCardHelpers';

interface TenantRequestApprovedBannerProps {
  item: StayRequestItem;
  isExistingItem: boolean;
  isAllotted: boolean;
  onOpenIdProof: (item: StayRequestItem) => void;
  onPayMoveIn: (item: StayRequestItem) => void;
  navigation: any;
}

export const TenantRequestApprovedBanner: React.FC<TenantRequestApprovedBannerProps> = ({
  item,
  isExistingItem,
  isAllotted,
  onOpenIdProof,
  onPayMoveIn,
  navigation,
}) => {
  const isPaid =
    item.paymentStatus === 'Fully Paid' || item.paymentStatus === 'Advance Paid';

  return (
    <View
      style={{
        backgroundColor: isExistingItem || isAllotted ? '#F0FDF4' : '#F5F3FF',
        borderWidth: 1,
        borderColor: isExistingItem || isAllotted ? '#BBF7D0' : '#E9D5FF',
        padding: 12,
        borderRadius: 14,
      }}
    >
      {isExistingItem || isAllotted ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flex: 1, marginRight: 8 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Ionicons name="shield-checkmark" size={15} color="#16A34A" />
              <Text
                style={{
                  fontSize: 12.5,
                  fontWeight: '800',
                  color: '#16A34A',
                }}
              >
                Room Allotted • Resident Active
              </Text>
            </View>
            <Text style={{ fontSize: 11, color: '#475569', marginTop: 2, fontWeight: '500' }}>
              {item.roomNumber ? formatRoomLabel(item.roomNumber) : 'Room N/A'}
              {item.bedNumber ? ` • ${formatBedLabel(item.bedNumber)}` : ''}
              {item.floor ? ` (${formatFloorLabel(item.floor)})` : ''}
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <TouchableOpacity
              style={{
                backgroundColor: '#16A34A',
                paddingVertical: 7,
                paddingHorizontal: 12,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
                elevation: 1,
              }}
              activeOpacity={0.8}
              onPress={() =>
                showRoomAllottedAlert({
                  item,
                  isExistingItem,
                  onPayMoveIn,
                  navigation,
                })
              }
            >
              <Ionicons name="checkmark-done-circle" size={14} color="#FFFFFF" />
              <Text
                style={{
                  color: '#FFFFFF',
                  fontSize: 11.5,
                  fontWeight: '800',
                }}
              >
                {item.roomNumber
                  ? `Allotted ${formatRoomLabel(item.roomNumber)}`
                  : 'Allotted 🏠'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={{
                backgroundColor: '#FFFFFF',
                borderWidth: 1,
                borderColor: '#E2E8F0',
                paddingVertical: 7,
                paddingHorizontal: 10,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
              activeOpacity={0.8}
              onPress={() => onOpenIdProof(item)}
            >
              <Ionicons name="eye-outline" size={13} color="#7C3AED" />
              <Text
                style={{
                  color: '#7C3AED',
                  fontSize: 11,
                  fontWeight: '700',
                }}
              >
                Docs
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flex: 1, marginRight: 8 }}>
            <Text
              style={{
                fontSize: 12,
                fontWeight: '800',
                color: '#6D28D9',
              }}
            >
              ID Proof: {item.idProofStatus || 'Not Submitted'}
            </Text>
            <Text style={{ fontSize: 11, color: '#64748B', marginTop: 2 }}>
              {item.idProofStatus === 'Approved'
                ? isPaid
                  ? `${item.paymentStatus} (₹${item.paidAmount}) ✅ Move-in Ready!`
                  : 'Aadhaar verified ✅ Pay advance/rent to move in'
                : item.idProofStatus === 'Submitted'
                ? 'Under review by owner ⏳'
                : 'Upload Aadhaar front image'}
            </Text>
          </View>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
            }}
          >
            {item.idProofStatus === 'Approved' && (
              <TouchableOpacity
                style={{
                  backgroundColor: isPaid ? '#16A34A' : '#6D28D9',
                  paddingVertical: 7,
                  paddingHorizontal: 12,
                  borderRadius: 10,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  elevation: 1,
                }}
                activeOpacity={0.8}
                onPress={() => onPayMoveIn(item)}
              >
                <Ionicons
                  name={isPaid ? 'checkmark-done-circle' : 'card'}
                  size={13}
                  color="#FFFFFF"
                />
                <Text
                  style={{
                    color: '#FFFFFF',
                    fontSize: 11.5,
                    fontWeight: '800',
                  }}
                >
                  {isPaid ? 'Paid ✅' : 'Pay to Move In 💳'}
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={{
                backgroundColor:
                  item.idProofStatus === 'Approved' ? '#EDE9FE' : '#6D28D9',
                paddingVertical: 7,
                paddingHorizontal: 10,
                borderRadius: 10,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 4,
              }}
              activeOpacity={0.8}
              onPress={() => onOpenIdProof(item)}
            >
              <Ionicons
                name={
                  item.idProofStatus === 'Approved'
                    ? 'eye-outline'
                    : 'cloud-upload-outline'
                }
                size={13}
                color={item.idProofStatus === 'Approved' ? '#6D28D9' : '#FFFFFF'}
              />
              <Text
                style={{
                  color: item.idProofStatus === 'Approved' ? '#6D28D9' : '#FFFFFF',
                  fontSize: 11,
                  fontWeight: '800',
                }}
              >
                {item.idProofStatus === 'Approved'
                  ? 'ID'
                  : item.idProofStatus === 'Submitted'
                  ? 'View / Update'
                  : 'Upload ID'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};
