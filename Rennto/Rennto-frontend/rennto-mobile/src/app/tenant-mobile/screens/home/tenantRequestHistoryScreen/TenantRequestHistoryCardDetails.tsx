import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { StayRequestItem } from './TenantRequestHistoryScreen';
import { TenantRequestApprovedBanner } from './TenantRequestApprovedBanner';

interface TenantRequestHistoryCardDetailsProps {
  item: StayRequestItem;
  isExistingItem: boolean;
  isAllotted: boolean;
  onWithdraw: (id: string) => void;
  onOpenIdProof: (item: StayRequestItem) => void;
  onPayMoveIn: (item: StayRequestItem) => void;
  navigation: any;
}

export const TenantRequestHistoryCardDetails: React.FC<
  TenantRequestHistoryCardDetailsProps
> = ({
  item,
  isExistingItem,
  isAllotted,
  onWithdraw,
  onOpenIdProof,
  onPayMoveIn,
  navigation,
}) => {
  return (
    <View style={{ marginTop: 4 }}>
      {item.status === 'Approved' ? (
        <TenantRequestApprovedBanner
          item={item}
          isExistingItem={isExistingItem}
          isAllotted={isAllotted}
          onOpenIdProof={onOpenIdProof}
          onPayMoveIn={onPayMoveIn}
          navigation={navigation}
        />
      ) : item.status === 'Pending' ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FFFBEB',
            borderWidth: 1,
            borderColor: '#FDE68A',
            padding: 10,
            paddingHorizontal: 12,
            borderRadius: 12,
          }}
        >
          <View style={{ flex: 1, marginRight: 10 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Ionicons name="time-outline" size={15} color="#D97706" />
              <Text style={{ fontSize: 12, fontWeight: '800', color: '#B45309' }}>
                Awaiting Owner Approval
              </Text>
            </View>
            <Text style={{ fontSize: 10.5, color: '#78350F', marginTop: 1 }}>
              Your booking request is being reviewed by the hostel owner.
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => onWithdraw(item.id)}
            style={{
              backgroundColor: '#FEF2F2',
              borderWidth: 1,
              borderColor: '#FECACA',
              paddingVertical: 6,
              paddingHorizontal: 10,
              borderRadius: 8,
            }}
            activeOpacity={0.75}
          >
            <Text style={{ color: '#DC2626', fontSize: 11, fontWeight: '700' }}>
              Withdraw
            </Text>
          </TouchableOpacity>
        </View>
      ) : item.status === 'Rejected' ? (
        (() => {
          const paidAmt = Number(item.paidAmount || 0);
          const hasRefund =
            paidAmt > 0 ||
            item.paymentStatus === 'Refund Initiated' ||
            item.paymentStatus === 'Refund Completed';
          return (
            <View
              style={{
                backgroundColor: hasRefund ? '#FEF2F2' : '#F8FAFC',
                padding: 10,
                borderRadius: 12,
                borderWidth: 1,
                borderColor: hasRefund ? '#FECACA' : '#E2E8F0',
              }}
            >
              {hasRefund ? (
                <View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <Ionicons name="cash-outline" size={15} color="#DC2626" />
                    <Text style={{ fontSize: 12, fontWeight: '800', color: '#DC2626' }}>
                      Cancelled • Refund Initiated 💸
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, color: '#475569', marginTop: 2 }}>
                    Full refund of ₹{paidAmt} has been initiated to your payment source.
                  </Text>
                </View>
              ) : (
                <Text style={{ fontSize: 11.5, color: '#64748B' }}>
                  {item.adminNote || 'Request was not approved by the property owner.'}
                </Text>
              )}
            </View>
          );
        })()
      ) : null}
    </View>
  );
};
