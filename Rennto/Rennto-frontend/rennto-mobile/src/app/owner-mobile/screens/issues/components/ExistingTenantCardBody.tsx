import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeBedText,
  localizeFloorText,
  localizeRoomText,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';
import { TenantRequestItem } from '../../../../../context/TenantRequestsContext';
import {
  formatBedLabel,
  formatFloorLabel,
  formatRoomLabel,
} from '../../../../tenant-mobile/screens/home/HostelDetailsScreen/allottedRoomUtils';
import { styles } from './ExistingTenantCard.styles';

interface ExistingTenantCardBodyProps {
  request: TenantRequestItem;
  isVacate: boolean;
  isShifting: boolean;
  isExistingTenant: boolean;
  onOpenDoc: (docType: 'aadhaar' | 'receipt', request: TenantRequestItem) => void;
  onVerifyIdProof?: (request: TenantRequestItem) => void;
}

export const ExistingTenantCardBody: React.FC<ExistingTenantCardBodyProps> = ({
  request,
  isVacate,
  isShifting,
  isExistingTenant,
  onOpenDoc,
  onVerifyIdProof,
}) => {
  const { t } = useLanguage();
  return (
    <>
      {/* 2. ALLOCATION DETAILS */}
      {isExistingTenant ? (
        <View style={styles.existingAllocationCard}>
          <View style={styles.allocationGrid}>
            <View style={styles.allocationBadge}>
              <Text style={styles.allocationBadgeLabel}>{t('floor_upper')}</Text>
              <Text style={styles.allocationBadgeValue}>
                {request.currentFloor ? localizeFloorText(request.currentFloor, t) : t('ground_floor_label')}
              </Text>
            </View>
            <View style={styles.allocationDivider} />
            <View style={styles.allocationBadge}>
              <Text style={styles.allocationBadgeLabel}>{t('room_upper')}</Text>
              <Text style={styles.allocationBadgeValue}>{request.currentRoom || '101'}</Text>
            </View>
            <View style={styles.allocationDivider} />
            <View style={styles.allocationBadge}>
              <Text style={styles.allocationBadgeLabel}>{t('bed_upper')}</Text>
              <Text style={styles.allocationBadgeValue}>{request.currentBed || '1'}</Text>
            </View>
            <View style={styles.allocationDivider} />
            <View style={styles.allocationBadge}>
              <Text style={styles.allocationBadgeLabel}>{t('sharing_upper')}</Text>
              <Text style={styles.allocationBadgeValue}>
                {localizeSharingText(request.currentSharing || request.sharing || '1 Sharing', t)}
              </Text>
            </View>
          </View>
          <View style={styles.rentBadgeRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <Ionicons name="cash-outline" size={13} color="#16A34A" />
              <Text style={styles.rentBadgeText}>
                {t('monthly_rent')}:{' '}
                <Text style={{ fontWeight: '700', color: '#15803D' }}>
                  {request.monthlyRent || '₹6,500'}
                </Text>
              </Text>
            </View>
            {request.checkInDate ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Ionicons name="calendar-outline" size={12} color="#7C3AED" />
                <Text style={{ fontSize: 11.5, color: '#6D28D9', fontWeight: '600' }}>
                  {t('booking_summary_checkin')}:{' '}
                  <Text style={{ fontWeight: '700' }}>{request.checkInDate}</Text>
                </Text>
              </View>
            ) : null}
          </View>
        </View>
      ) : (
        <View
          style={[
            styles.routeContainer,
            isVacate && { backgroundColor: '#FFF5F5', borderColor: '#FECDD3' },
          ]}
        >
          {/* CURRENT ALLOCATION */}
          <View style={styles.routeCol}>
            <View style={styles.routeHeaderRow}>
              <Ionicons
                name="location"
                size={12}
                color={isVacate ? '#E11D48' : '#6D28D9'}
              />
              <Text style={styles.routeColLabel}>{t('current_allocation_upper')}</Text>
            </View>
            <Text style={styles.routeMainValue}>
              {localizeRoomText(request.currentRoom ? formatRoomLabel(request.currentRoom) : 'Room 101', t)}
              {request.currentBed ? ` • ${localizeBedText(formatBedLabel(request.currentBed), t)}` : ''}
            </Text>
            <Text style={styles.routeSubValue}>
              {request.currentFloor ? localizeFloorText(formatFloorLabel(request.currentFloor), t) : `${t('floor')} 1`}
              {request.currentSharing ? ` (${localizeSharingText(request.currentSharing, t)})` : ''}
            </Text>
          </View>

          {/* DIRECTION ARROW OR VACATE ICON */}
          <View style={styles.routeArrowCol}>
            <Ionicons
              name={isVacate ? 'exit-outline' : 'arrow-forward'}
              size={20}
              color={isVacate ? '#E11D48' : '#7C3AED'}
            />
          </View>

          {/* REQUESTED ACTION / DESTINATION */}
          <View style={styles.routeCol}>
            {isVacate ? (
              /* VACATE HOSTEL SPECIFIC UI: NO DESTINATION ROOM OR BED */
              <View>
                <View style={styles.routeHeaderRow}>
                  <Ionicons name="alert-circle" size={12} color="#E11D48" />
                  <Text style={[styles.routeColLabel, { color: '#E11D48' }]}>
                    {t('requested_action_upper')}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.routeMainValue,
                    { color: '#BE123C', fontWeight: '800' },
                  ]}
                >
                  {t('vacate_hostel')}
                </Text>
                <Text style={[styles.routeSubValue, { color: '#E11D48' }]}>
                  {t('permanent_exit')}
                </Text>
              </View>
            ) : isShifting ? (
              /* TENANT SHIFTING SPECIFIC UI: DESTINATION PROPERTY + ALLOCATION */
              <View>
                <View style={styles.routeHeaderRow}>
                  <Ionicons name="business" size={12} color="#0284C7" />
                  <Text style={[styles.routeColLabel, { color: '#0284C7' }]}>
                    {t('requested_destination_upper')}
                  </Text>
                </View>
                <Text
                  style={[
                    styles.routeMainValue,
                    { color: '#0369A1', fontWeight: '800' },
                  ]}
                  numberOfLines={1}
                >
                  {request.destinationProperty || t('branch_2')}
                </Text>
                <Text style={styles.routeSubValue}>
                  {request.requestedRoom ? localizeRoomText(request.requestedRoom, t) : t('tbd_label')} •{' '}
                  {request.requestedBed ? localizeBedText(String(request.requestedBed), t) : t('tbd_label')}
                </Text>
              </View>
            ) : (
              /* ROOM CHANGE SPECIFIC UI */
              <View>
                <View style={styles.routeHeaderRow}>
                  <Ionicons name="bed" size={12} color="#6D28D9" />
                  <Text style={[styles.routeColLabel, { color: '#6D28D9' }]}>
                    {t('requested_room_upper')}
                  </Text>
                </View>
                <Text style={[styles.routeMainValue, { fontWeight: '800' }]}>
                  {request.requestedRoom ? localizeRoomText(formatRoomLabel(request.requestedRoom), t) : t('tbd_label')}
                  {request.requestedBed ? ` • ${localizeBedText(formatBedLabel(request.requestedBed), t)}` : ''}
                </Text>
                <Text style={styles.routeSubValue}>
                  {request.requestedFloor ? localizeFloorText(formatFloorLabel(request.requestedFloor), t) : t('tbd_label')}
                  {request.requestedSharing
                    ? ` (${localizeSharingText(request.requestedSharing, t)})`
                    : ''}
                </Text>
              </View>
            )}
          </View>
        </View>
      )}

      {/* 3. REASON CALLOUT BOX */}
      {request.reason ? (
        <View
          style={[
            styles.reasonBox,
            isVacate && { backgroundColor: '#FFF1F2', borderColor: '#FFE4E6' },
          ]}
        >
          <Ionicons
            name={
              isVacate
                ? 'information-circle-outline'
                : 'chatbox-ellipses-outline'
            }
            size={15}
            color={isVacate ? '#E11D48' : '#64748B'}
            style={{ marginTop: 1 }}
          />
          <Text style={styles.reasonText}>
            <Text
              style={{
                fontWeight: '700',
                color: isVacate ? '#9F1239' : '#334155',
              }}
            >
              {t('reason_label')}:{' '}
            </Text>
            {request.reason}
          </Text>
        </View>
      ) : null}

      {/* 4. STEP 1: UPLOADED DOCUMENTS (AADHAAR FRONT/BACK + RECEIPT) */}
      {(request.requestSource !== 'stay_request' ||
        Boolean(request.aadhaarNumber || request.aadhaarFrontImage || request.paymentReceiptUrl)) && (
      <View style={styles.docsSection}>
        <View style={styles.docsHeader}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, flex: 1 }}>
            <Ionicons name="shield-checkmark" size={14} color="#6D28D9" />
            <Text style={styles.docsHeaderTitle}>{t('step1_tenant_verification_docs')}</Text>
          </View>
          <View
            style={{
              paddingHorizontal: 7,
              paddingVertical: 2,
              borderRadius: 6,
              backgroundColor: request.idProofStatus === 'Approved' ? '#DCFCE7' : '#FEF3C7',
            }}
          >
            <Text
              style={{
                fontSize: 10,
                fontWeight: '700',
                color: request.idProofStatus === 'Approved' ? '#16A34A' : '#D97706',
              }}
            >
              {request.idProofStatus === 'Approved'
                ? `${t('verified_status')} \u2705`
                : `${t('under_review_status')} \u23f3`}
            </Text>
          </View>
        </View>

        <Text style={{ fontSize: 11, color: '#64748B', marginBottom: 8 }}>
          {t('aadhaar_id_prefix')}: <Text style={{ fontWeight: '700', color: '#1E293B' }}>{request.aadhaarNumber || t('provided_label')}</Text>
        </Text>

        <View style={styles.docsButtonsRow}>
          {/* View Aadhaar Document (Front & Back) */}
          <TouchableOpacity
            style={styles.docBtn}
            onPress={() => {
              if (onVerifyIdProof) onVerifyIdProof(request);
              else onOpenDoc('aadhaar', request);
            }}
            activeOpacity={0.7}
          >
            <Ionicons name="id-card-outline" size={13} color="#7C3AED" />
            <Text style={styles.docBtnText}>{t('verify_aadhaar_fb')}</Text>
            <Ionicons name="eye-outline" size={12} color="#7C3AED" />
          </TouchableOpacity>

          {/* View Payment Receipt */}
          <TouchableOpacity
            style={[styles.docBtn, { backgroundColor: '#F0FDF4', borderColor: '#BBF7D0' }]}
            onPress={() => onOpenDoc('receipt', request)}
            activeOpacity={0.7}
          >
            <Ionicons name="receipt-outline" size={13} color="#16A34A" />
            <Text style={[styles.docBtnText, { color: '#16A34A' }]}>
              {t('view_receipt')}
            </Text>
            <Ionicons name="eye-outline" size={12} color="#16A34A" />
          </TouchableOpacity>
        </View>
      </View>
      )}
    </>
  );
};
