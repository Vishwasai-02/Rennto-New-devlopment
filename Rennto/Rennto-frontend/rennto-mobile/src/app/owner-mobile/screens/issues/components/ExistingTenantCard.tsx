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
} from '../../../../../context/TenantRequestsContext';
import styles from './ExistingTenantCard.styles';
import { TYPE_CONFIG, STATUS_THEMES } from './ExistingTenantCard.helpers';
import { ExistingTenantCardBody } from './ExistingTenantCardBody';

interface ExistingTenantCardProps {
  request: TenantRequestItem;
  onRequestAction: (action: 'approve' | 'reject', request: TenantRequestItem) => void;
  onOpenDoc: (docType: 'aadhaar' | 'receipt', request: TenantRequestItem) => void;
  onUpdateStatus: (id: string, status: TenantRequestStatus) => void;
  onVerifyIdProof?: (request: TenantRequestItem) => void;
}

export const ExistingTenantCard: React.FC<ExistingTenantCardProps> = ({
  request,
  onRequestAction,
  onOpenDoc,
  onUpdateStatus,
  onVerifyIdProof,
}) => {
  const { t } = useLanguage();
  const isVacate =
    request.type === 'Vacate Hostel' || (request.type as string) === 'Vacate';
  const isShifting = request.type === 'Tenant Shifting';
  const isExistingTenant =
    request.type === 'Existing Tenant' ||
    (request.type as string) === 'Existing Resident' ||
    request.category === 'Existing Tenant';
  const typeConfig = TYPE_CONFIG[request.type] || TYPE_CONFIG['Existing Resident'] || TYPE_CONFIG['Room Change'];
  const statusTheme = STATUS_THEMES[request.status] || STATUS_THEMES.Pending;
  const localizedStatus =
    request.status === 'Approved'
      ? t('approved_status')
      : request.status === 'Rejected'
      ? t('rejected_status')
      : t('pending_status_short');
  const localizedTypeLabel =
    isVacate
      ? t('vacate_hostel')
      : isShifting
      ? t('tenant_shifting')
      : isExistingTenant
      ? t('existing_resident')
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

  const handleAllotRoomPress = () => {
    if (request.idProofStatus !== 'Approved') {
      const idStatusText =
        request.idProofStatus === 'Submitted'
          ? t('under_review_status')
          : request.idProofStatus === 'Rejected'
          ? t('rejected_status')
          : t('pending_review_status');
      Alert.alert(
        t('step1_verify_docs'),
        t('tenant_docs_verify_or_allot_msg', { status: idStatusText }),
        [
          { text: t('cancel'), style: 'cancel' },
          {
            text: t('review_documents'),
            onPress: () => {
              if (onVerifyIdProof) onVerifyIdProof(request);
              else onOpenDoc('aadhaar', request);
            },
          },
          {
            text: t('allot_room_now'),
            onPress: () => onUpdateStatus(request.id, 'Approved'),
          },
        ]
      );
    } else {
      Alert.alert(
        t('step2_confirm_allotment'),
        t('confirm_allot_floor_room_bed_msg', {
          floor: request.currentFloor ? localizeFloorText(request.currentFloor, t) : t('floor'),
          room: request.currentRoom ? localizeRoomText(request.currentRoom, t) : t('not_available'),
          bed: localizeBedText(String(request.currentBed || '1'), t),
          name: request.tenantName,
        }),
        [
          { text: t('cancel'), style: 'cancel' },
          {
            text: t('confirm_and_allot'),
            onPress: () => onUpdateStatus(request.id, 'Approved'),
          },
        ]
      );
    }
  };

  return (
    <View
      style={[
        styles.card,
        { borderLeftColor: isVacate ? '#E11D48' : '#7C3AED' },
      ]}
    >
      {/* 1. TOP HEADER: TENANT INFO, REQUEST TYPE & STATUS */}
      <View style={styles.topRow}>
        <View style={styles.tenantInfoWrap}>
          <View
            style={[
              styles.avatar,
              { backgroundColor: isVacate ? '#E11D48' : '#7C3AED' },
            ]}
          >
            <Text style={styles.avatarText}>
              {(request.tenantName || 'T').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={styles.tenantName} numberOfLines={1}>
              {request.tenantName}
            </Text>
            <View style={styles.metaRow}>
              <Ionicons name="call" size={11} color="#64748B" />
              <Text style={styles.phoneText}>{request.phone}</Text>
              <Text style={styles.bullet}>•</Text>
              <Ionicons name="business" size={11} color="#64748B" />
              <Text style={styles.propertyText} numberOfLines={1}>
                {request.propertyName}
              </Text>
            </View>
            {request.ownerName && (
              <Text style={styles.ownerText}>
                {t('owner_label')}: <Text style={{ fontWeight: '600', color: '#475569' }}>{request.ownerName}</Text>
              </Text>
            )}
          </View>
        </View>

        <View style={styles.badgeColumn}>
          {/* Request Type Badge */}
          <View
            style={[
              styles.typeBadge,
              { backgroundColor: typeConfig.bg },
            ]}
          >
            <Ionicons name={typeConfig.icon} size={11} color={typeConfig.text} />
            <Text style={[styles.typeBadgeText, { color: typeConfig.text }]}>
              {localizedTypeLabel}
            </Text>
          </View>

          {/* Status Badge */}
          <View style={[styles.statusBadge, { backgroundColor: statusTheme.bg }]}>
            <Ionicons name={statusTheme.icon} size={11} color={statusTheme.text} />
            <Text style={[styles.statusBadgeText, { color: statusTheme.text }]}>
              {localizedStatus}
            </Text>
          </View>
        </View>
      </View>

      <ExistingTenantCardBody
        request={request}
        isVacate={isVacate}
        isShifting={isShifting}
        isExistingTenant={isExistingTenant}
        onOpenDoc={onOpenDoc}
        onVerifyIdProof={onVerifyIdProof}
      />

      {/* 5. FOOTER: CREATED TIME & ACTION BUTTONS */}
      <View style={styles.footer}>
        <View style={styles.footerMetaRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="time-outline" size={12} color="#94A3B8" />
            <Text style={styles.dateText}>{t('requested_prefix')}: {request.createdAt}</Text>
          </View>
          <Text style={styles.categoryNote}>{t('existing_resident')}</Text>
        </View>

        <View style={styles.actionsRow}>
          {/* Call Tenant */}
          <TouchableOpacity
            onPress={handleCall}
            style={[styles.actionBtn, styles.callBtn]}
            activeOpacity={0.7}
          >
            <Ionicons name="call" size={13} color="#2563EB" />
            <Text style={[styles.actionBtnText, { color: '#2563EB' }]}>
              {t('call_action')}
            </Text>
          </TouchableOpacity>

          {/* Pending: Vacate Accept, 2-Step Verification Allotment, or Approve & Reject */}
          {request.status === 'Pending' && (
            <>
              {isVacate ? (
                <TouchableOpacity
                  onPress={() => onRequestAction('approve', request)}
                  style={[styles.actionBtn, styles.approveBtn, { flex: 1.5 }]}
                  activeOpacity={0.7}
                >
                  <Ionicons name="checkmark-circle" size={14} color="#16A34A" />
                  <Text style={[styles.actionBtnText, { color: '#16A34A' }]}>
                    {t('accept_action')}
                  </Text>
                </TouchableOpacity>
              ) : isExistingTenant ? (
                <TouchableOpacity
                  onPress={handleAllotRoomPress}
                  style={[styles.actionBtn, styles.approveBtn, { flex: 1.5, backgroundColor: '#DCFCE7', borderColor: '#16A34A' }]}
                  activeOpacity={0.7}
                >
                  <Ionicons name="bed" size={14} color="#15803D" />
                  <Text style={[styles.actionBtnText, { color: '#15803D' }]}>
                    {t('allot_room_bed_title')}
                  </Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={() => onRequestAction('approve', request)}
                  style={[styles.actionBtn, styles.approveBtn]}
                  activeOpacity={0.7}
                >
                  <Ionicons name="checkmark-circle" size={14} color="#16A34A" />
                  <Text style={[styles.actionBtnText, { color: '#16A34A' }]}>
                    {t('approve_action')}
                  </Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity
                onPress={() => onRequestAction('reject', request)}
                style={[styles.actionBtn, styles.rejectBtn]}
                activeOpacity={0.7}
              >
                <Ionicons name="close-circle" size={14} color="#DC2626" />
                <Text style={[styles.actionBtnText, { color: '#DC2626' }]}>
                  {t('reject_action')}
                </Text>
              </TouchableOpacity>
            </>
          )}

          {/* Approved: Reopen option */}
          {request.status === 'Approved' && (
            <TouchableOpacity
              onPress={() => onUpdateStatus(request.id, 'Pending')}
              style={[styles.actionBtn, styles.reopenBtn]}
              activeOpacity={0.7}
            >
              <Ionicons name="refresh-outline" size={13} color="#475569" />
              <Text style={[styles.actionBtnText, { color: '#475569' }]}>
                {t('reopen_btn')}
              </Text>
            </TouchableOpacity>
          )}

          {/* Rejected: Re-evaluate option */}
          {request.status === 'Rejected' && (
            <TouchableOpacity
              onPress={() => onUpdateStatus(request.id, 'Pending')}
              style={[styles.actionBtn, styles.reopenBtn]}
              activeOpacity={0.7}
            >
              <Ionicons name="refresh-outline" size={13} color="#475569" />
              <Text style={[styles.actionBtnText, { color: '#475569' }]}>
                {t('re_evaluate_btn')}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </View>
  );
};
