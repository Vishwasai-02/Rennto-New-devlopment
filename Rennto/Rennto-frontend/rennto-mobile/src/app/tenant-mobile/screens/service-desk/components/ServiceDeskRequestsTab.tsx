import React from 'react';
import { View, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../../../../components/common/EmptyState';
import {
  StayRequestPayload,
  StayRequestType,
} from '../../../../../services/api/stayRequestApi';
import {
  formatBedLabel,
  formatFloorLabel,
  formatRoomLabel,
  formatSharingLabel,
} from '../../home/HostelDetailsScreen/allottedRoomUtils';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { styles as s } from '../TenantServiceDeskScreen.styles';

export type StayRequest = StayRequestPayload;
export type RequestFilter = 'All' | StayRequestType;

interface ServiceDeskRequestsTabProps {
  stayRequests: StayRequestPayload[];
  requestFilter: RequestFilter;
  setRequestFilter: (f: RequestFilter) => void;
  filteredRequests: StayRequestPayload[];
  onOpenNewRequest: (defaultType: StayRequestType) => void;
  onWithdrawRequest: (id: string, type?: string) => void;
}

function getStatusBadgeTheme(status?: string) {
  const lower = String(status || '').toLowerCase();
  if (lower === 'approved') {
    return { bg: '#DCFCE7', text: '#15803D', label: 'Approved' };
  }
  if (lower === 'rejected') {
    return { bg: '#FEE2E2', text: '#DC2626', label: 'Rejected' };
  }
  return { bg: '#FEF3C7', text: '#B45309', label: 'Pending Owner Review' };
}

export const ServiceDeskRequestsTab: React.FC<ServiceDeskRequestsTabProps> = ({
  stayRequests,
  requestFilter,
  setRequestFilter,
  filteredRequests,
  onOpenNewRequest,
  onWithdrawRequest,
}) => {
  const { t } = useLanguage();

  const getFilterLabel = (filter: RequestFilter) => {
    switch (filter) {
      case 'All':
        return t('cat_all') || 'All';
      case 'Room Change':
        return t('room_change') || 'Room Change';
      case 'Vacate Notice':
        return t('vacate_notice') || 'Vacate Notice';
      default:
        return filter;
    }
  };

  return (
    <View>
      {/* Primary Submit Request Button */}
      <TouchableOpacity
        style={s.primaryActionButton}
        onPress={() => onOpenNewRequest('Room Change')}
        activeOpacity={0.88}
      >
        <Ionicons name="paper-plane" size={17} color="#FFFFFF" />
        <Text style={s.primaryActionButtonText}>
          {t('new_request_to_owner') || 'New Request to Owner'}
        </Text>
      </TouchableOpacity>

      {/* Request Type Filters */}
      <View style={s.sectionRow}>
        <Text style={s.sectionTitle}>
          {t('my_submitted_requests') || 'My Submitted Requests'}
        </Text>
        <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>
          {stayRequests.length} active
        </Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {(['All', 'Room Change', 'Vacate Notice'] as const).map((filter) => {
            const active = requestFilter === filter;
            return (
              <TouchableOpacity
                key={filter}
                style={[s.filterChip, active && s.filterChipActive]}
                onPress={() => setRequestFilter(filter)}
                activeOpacity={0.8}
              >
                <Text style={[s.filterChipText, active && s.filterChipTextActive]}>
                  {getFilterLabel(filter)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </ScrollView>

      {/* Requests List or Empty State */}
      {filteredRequests.length === 0 ? (
        <EmptyState
          imageSource={require('../../../../../../assets/images/empty_service_requests.png')}
          title={t('no_requests_found') || 'No Requests Found'}
          subtitle={
            requestFilter !== 'All'
              ? `You haven't submitted any ${requestFilter} requests to the owner.`
              : "You haven't submitted any room change or vacate requests yet."
          }
          compact
        />
      ) : (
        <View>
          {filteredRequests.map((req) => {
            const isRoomChange = req.type === 'Room Change';
            const badge = getStatusBadgeTheme(req.status);
            const isPending =
              String(req.status || '').toLowerCase().includes('pending');

            const currentSummary = [
              req.currentFloor ? formatFloorLabel(req.currentFloor) : '',
              req.currentRoom ? formatRoomLabel(req.currentRoom) : '',
              req.currentBed ? formatBedLabel(req.currentBed) : '',
            ]
              .filter(Boolean)
              .join(' • ');

            const requestedSummary = [
              req.requestedFloor ? formatFloorLabel(req.requestedFloor) : '',
              req.requestedRoom ? formatRoomLabel(req.requestedRoom) : '',
              req.requestedBed ? formatBedLabel(req.requestedBed) : '',
            ]
              .filter(Boolean)
              .join(' • ');

            const sharingLabel = formatSharingLabel(req.preferredSharing || '');
            const sharingSummary = sharingLabel
              ? `${sharingLabel}${req.roomAcType ? ` • ${req.roomAcType}` : ''}`
              : '';

            return (
              <View key={req.id} style={s.requestCard}>
                <View style={s.requestTopRow}>
                  <View style={s.requestTypeHeader}>
                    <View style={s.typeIconWrap}>
                      <Ionicons
                        name={isRoomChange ? 'bed' : 'exit'}
                        size={16}
                        color="#6D28D9"
                      />
                    </View>
                    <View style={s.requestTypeTextWrap}>
                      <Text style={s.requestTypeTitle}>{req.type}</Text>
                      <Text style={s.requestDate}>
                        {req.propertyName ? `${req.propertyName} • ` : ''}
                        Submitted {req.dateSubmitted}
                      </Text>
                    </View>
                  </View>
                  <View style={[s.statusBadge, { backgroundColor: badge.bg }]}>
                    <Text style={[s.statusBadgeText, { color: badge.text }]}>
                      {badge.label}
                    </Text>
                  </View>
                </View>

                <View style={s.requestDetailsBox}>
                  {isRoomChange && currentSummary ? (
                    <Text style={{ fontSize: 11.5, color: '#64748B', marginBottom: 4 }}>
                      Current: {currentSummary}
                      {req.currentSharing ? ` (${formatSharingLabel(req.currentSharing)})` : ''}
                    </Text>
                  ) : null}

                  <Text style={s.requestTargetText}>
                    {isRoomChange
                      ? `Requested: ${requestedSummary || req.target}`
                      : req.target}
                  </Text>

                  {isRoomChange && sharingSummary ? (
                    <Text
                      style={{
                        fontSize: 12,
                        fontWeight: '600',
                        color: '#6D28D9',
                        marginBottom: 4,
                      }}
                    >
                      Preferred Sharing: {sharingSummary}
                      {req.requestedRent
                        ? ` • ₹${Number(req.requestedRent).toLocaleString('en-IN')}/mo`
                        : ''}
                    </Text>
                  ) : null}

                  <Text style={s.requestReasonText}>&ldquo;{req.reason}&rdquo;</Text>

                  {req.effectiveDate ? (
                    <View style={s.requestEffectiveRow}>
                      <Ionicons name="calendar-outline" size={13} color="#6D28D9" />
                      <Text style={s.requestEffectiveText}>
                        Desired Date: {req.effectiveDate}
                      </Text>
                    </View>
                  ) : null}

                  {req.adminNote ? (
                    <Text style={{ fontSize: 11.5, color: '#0F172A', marginTop: 6 }}>
                      Owner Note: {req.adminNote}
                    </Text>
                  ) : null}
                </View>

                <View style={s.requestFooterRow}>
                  <Text style={s.remarksText}>
                    {isPending
                      ? 'Owner will respond within 24-48 hrs'
                      : `Status: ${badge.label}`}
                  </Text>
                  {isPending && (
                    <TouchableOpacity
                      onPress={() => onWithdrawRequest(req.id, req.type)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={s.withdrawText}>Withdraw</Text>
                    </TouchableOpacity>
                  )}
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
};
