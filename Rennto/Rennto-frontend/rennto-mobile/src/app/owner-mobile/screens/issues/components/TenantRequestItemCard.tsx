import React from 'react';
import { View, Text, TouchableOpacity, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeBedText,
  localizeFloorText,
  localizeRoomText,
} from '../../../../../utils/translations/domainLabels';
import {
  TenantRequestItem,
  TenantRequestStatus,
  TenantRequestType,
} from '../../../../../context/TenantRequestsContext';
import { issueStyles } from '../css/IssuesScreen.styles';

interface TenantRequestItemCardProps {
  request: TenantRequestItem;
  onUpdateStatus: (id: string, status: TenantRequestStatus) => void;
  onDelete?: (id: string) => void;
}

const TYPE_THEMES: Record<
  TenantRequestType,
  { bg: string; text: string; icon: keyof typeof Ionicons.glyphMap }
> = {
  'New Tenant Joining': { bg: '#EDE9FE', text: '#7C3AED', icon: 'person-add-outline' },
  'Existing Tenant': { bg: '#EDE9FE', text: '#6D28D9', icon: 'home-outline' },
  'Room Change': { bg: '#EDE9FE', text: '#6D28D9', icon: 'business-outline' },
  'Floor Change': { bg: '#E0F2FE', text: '#0284C7', icon: 'layers-outline' },
  'Bed Change': { bg: '#FEF3C7', text: '#D97706', icon: 'bed-outline' },
  'Tenant Shifting': { bg: '#E0F2FE', text: '#0284C7', icon: 'business-outline' },
  'Vacate Hostel': { bg: '#FFE4E6', text: '#E11D48', icon: 'exit-outline' },
};

const STATUS_THEMES: Record<
  TenantRequestStatus,
  { bg: string; text: string; border: string }
> = {
  Pending: { bg: '#FEF3C7', text: '#D97706', border: '#F59E0B' },
  Approved: { bg: '#DCFCE7', text: '#16A34A', border: '#22C55E' },
  Rejected: { bg: '#FEE2E2', text: '#DC2626', border: '#EF4444' },
};

export const TenantRequestItemCard: React.FC<TenantRequestItemCardProps> = ({
  request,
  onUpdateStatus,
}) => {
  const { t } = useLanguage();
  const isVacate = request.type === 'Vacate Hostel' || (request.type as string) === 'Vacate';
  const typeTheme = TYPE_THEMES[request.type] || TYPE_THEMES['Room Change'];
  const statusTheme = STATUS_THEMES[request.status] || STATUS_THEMES.Pending;
  const localizedStatus =
    request.status === 'Approved'
      ? t('approved_status')
      : request.status === 'Rejected'
      ? t('rejected_status')
      : t('pending_status_short');
  const localizedType =
    isVacate
      ? t('vacate_hostel')
      : request.type === 'New Tenant Joining'
      ? t('new_tenant_joining')
      : request.type === 'Existing Tenant'
      ? t('existing_tenant')
      : request.type === 'Floor Change'
      ? t('floor_change')
      : request.type === 'Bed Change'
      ? t('bed_change')
      : request.type === 'Tenant Shifting'
      ? t('tenant_shifting')
      : t('room_change');

  const handleCall = () => {
    if (!request.phone) {
      Alert.alert(t('phone_not_available'), t('no_phone_found_tenant'));
      return;
    }
    Linking.openURL(`tel:${request.phone}`).catch(() => {
      Alert.alert(t('unable_make_call'), t('phone_number_value', { phone: request.phone }));
    });
  };

  return (
    <View
      style={[
        issueStyles.requestCard,
        isVacate && { borderLeftColor: '#E11D48' },
      ]}
    >
      {/* 1. TOP HEADER: TENANT INFO, TYPE TAG & STATUS BADGE */}
      <View style={issueStyles.issueCardTop}>
        <View style={issueStyles.issueTenantWrap}>
          <View
            style={[
              issueStyles.tenantAvatar,
              { backgroundColor: isVacate ? '#E11D48' : '#4F46E5' },
            ]}
          >
            <Text style={issueStyles.tenantAvatarText}>
              {(request.tenantName || 'T').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View>
            <Text style={issueStyles.tenantName}>{request.tenantName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2, gap: 4 }}>
              <Ionicons name="call" size={11} color="#64748B" />
              <Text style={{ fontSize: 11, color: '#64748B', fontWeight: '500' }}>
                {request.phone}
              </Text>
            </View>
          </View>
        </View>

        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {/* Request Type Badge */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              backgroundColor: typeTheme.bg,
              paddingHorizontal: 8,
              paddingVertical: 3,
              borderRadius: 6,
              gap: 4,
            }}
          >
            <Ionicons name={typeTheme.icon} size={11} color={typeTheme.text} />
            <Text style={{ fontSize: 10, fontWeight: '700', color: typeTheme.text }}>
              {localizedType}
            </Text>
          </View>

          {/* Status Badge */}
          <View style={[issueStyles.statusBadge, { backgroundColor: statusTheme.bg }]}>
            <Text style={[issueStyles.statusBadgeText, { color: statusTheme.text }]}>
              {localizedStatus}
            </Text>
          </View>
        </View>
      </View>

      {/* 2. CHANGE ROUTE (CURRENT -> REQUESTED LOCATION OR VACATE ACTION) */}
      <View style={issueStyles.requestRouteContainer}>
        <View style={issueStyles.requestRouteItem}>
          <Text style={issueStyles.requestRouteLabel}>{t('current_room_upper')}</Text>
          <Text style={issueStyles.requestRouteValue}>
            {localizeFloorText(request.currentFloor || '', t)} • {localizeRoomText(request.currentRoom || '', t)}
            {request.currentBed ? ` (${localizeBedText(String(request.currentBed), t)})` : ''}
          </Text>
        </View>

        <View style={issueStyles.requestRouteArrow}>
          <Ionicons
            name={isVacate ? 'exit-outline' : 'arrow-forward'}
            size={18}
            color={isVacate ? '#E11D48' : '#7C3AED'}
          />
        </View>

        <View style={issueStyles.requestRouteItem}>
          <Text
            style={[
              issueStyles.requestRouteLabel,
              { color: isVacate ? '#E11D48' : '#7C3AED' },
            ]}
          >
            {isVacate ? t('requested_action_upper') : t('requested_upper')}
          </Text>
          <Text
            style={[
              issueStyles.requestRouteValue,
              {
                fontWeight: '700',
                color: isVacate ? '#BE123C' : '#0F172A',
              },
            ]}
          >
            {isVacate
              ? t('vacate_hostel')
              : `${request.requestedFloor ? localizeFloorText(request.requestedFloor, t) : t('not_available')} • ${request.requestedRoom ? localizeRoomText(request.requestedRoom, t) : t('not_available')}${request.requestedBed ? ` (${localizeBedText(String(request.requestedBed), t)})` : ''}`}
          </Text>
        </View>
      </View>

      {/* 3. REASON CALLOUT BOX */}
      <View
        style={[
          issueStyles.requestReasonBox,
          isVacate && { backgroundColor: '#FFF1F2' },
        ]}
      >
        <Ionicons
          name={isVacate ? 'information-circle-outline' : 'chatbox-ellipses-outline'}
          size={15}
          color={isVacate ? '#E11D48' : '#64748B'}
          style={{ marginTop: 2 }}
        />
        <Text style={issueStyles.requestReasonText}>
          <Text style={{ fontWeight: '700', color: isVacate ? '#9F1239' : '#334155' }}>
            {t('reason_label')}:{' '}
          </Text>
          {request.reason}
        </Text>
      </View>

      {/* 4. FOOTER: CREATED DATE & BALANCED ACTION BUTTONS (NEVER OVERFLOW) */}
      <View style={issueStyles.requestFooter}>
        <View style={issueStyles.requestFooterMetaRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="time-outline" size={12} color="#94A3B8" />
            <Text style={issueStyles.issueDate}>
              {t('requested_prefix')}: {request.createdAt}
            </Text>
          </View>
        </View>

        <View style={issueStyles.requestActionBtnsRow}>
          {/* Quick Call Tenant Button */}
          <TouchableOpacity
            onPress={handleCall}
            style={[
              issueStyles.requestActionBtn,
              { backgroundColor: '#EFF6FF', borderColor: '#BFDBFE' },
            ]}
            activeOpacity={0.7}
          >
            <Ionicons name="call-outline" size={13} color="#2563EB" />
            <Text
              style={[issueStyles.requestActionBtnText, { color: '#2563EB' }]}
              numberOfLines={1}
            >
              {t('call_action')}
            </Text>
          </TouchableOpacity>

          {/* Pending: Approve & Reject */}
          {request.status === 'Pending' && (
            <>
              <TouchableOpacity
                onPress={() => onUpdateStatus(request.id, 'Approved')}
                style={[
                  issueStyles.requestActionBtn,
                  { backgroundColor: '#DCFCE7', borderColor: '#BBF7D0' },
                ]}
                activeOpacity={0.7}
              >
                <Ionicons name="checkmark-circle-outline" size={14} color="#16A34A" />
                <Text
                  style={[issueStyles.requestActionBtnText, { color: '#16A34A' }]}
                  numberOfLines={1}
                >
                  {t('approve_action')}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onUpdateStatus(request.id, 'Rejected')}
                style={[
                  issueStyles.requestActionBtn,
                  { backgroundColor: '#FEE2E2', borderColor: '#FECACA' },
                ]}
                activeOpacity={0.7}
              >
                <Ionicons name="close-circle-outline" size={14} color="#DC2626" />
                <Text
                  style={[issueStyles.requestActionBtnText, { color: '#DC2626' }]}
                  numberOfLines={1}
                >
                  {t('reject_action')}
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* Approved: Option to revert to Pending */}
          {request.status === 'Approved' && (
            <TouchableOpacity
              onPress={() => onUpdateStatus(request.id, 'Pending')}
              style={[
                issueStyles.requestActionBtn,
                { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
              ]}
              activeOpacity={0.7}
            >
              <Text
                style={[issueStyles.requestActionBtnText, { color: '#334155' }]}
                numberOfLines={1}
              >
                {t('reopen_btn')}
              </Text>
            </TouchableOpacity>
          )}

          {/* Rejected: Option to Re-evaluate / Reopen */}
          {request.status === 'Rejected' && (
            <TouchableOpacity
              onPress={() => onUpdateStatus(request.id, 'Pending')}
              style={[
                issueStyles.requestActionBtn,
                { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
              ]}
              activeOpacity={0.7}
            >
              <Text
                style={[issueStyles.requestActionBtnText, { color: '#334155' }]}
                numberOfLines={1}
              >
                {t('re_evaluate_btn')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};

export default TenantRequestItemCard;
