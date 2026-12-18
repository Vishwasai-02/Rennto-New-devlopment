import React from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { EmptyState } from '../../../../../components/common/EmptyState';
import { RequestTypeFilterChips } from './RequestTypeFilterChips';
import { RequestStatusCardsRow, TenantRequestFilter } from './RequestStatusCardsRow';
import { NewTenantJoiningCard } from './NewTenantJoiningCard';
import { ExistingTenantCard } from './ExistingTenantCard';
import { RequestTypeFilterTab, TenantRequestItem } from '../../../../../context/TenantRequestsContext';
import { issueStyles } from '../css/IssuesScreen.styles';

export interface OwnerTenantRequestsTabProps {
  activeTypeFilter: RequestTypeFilterTab;
  setActiveTypeFilter: (filter: RequestTypeFilterTab) => void;
  typeCounts: any;
  activeRequestFilter: TenantRequestFilter;
  setActiveRequestFilter: (filter: TenantRequestFilter) => void;
  computedRequestCounts: { all: number; pending: number; approved: number; rejected: number };
  requestSearchQuery: string;
  setRequestSearchQuery: (query: string) => void;
  filteredRequests: TenantRequestItem[];
  onRequestAction: (action: 'approve' | 'reject', req: TenantRequestItem) => void;
  onUpdateStatus: (id: string, status: any) => void;
  onReviewIdProof: (req: TenantRequestItem) => void;
  onOpenDoc: (docType: 'aadhaar' | 'receipt', req: TenantRequestItem) => void;
  onAllotRoom: (req: TenantRequestItem) => void;
  t: (key: string) => string;
}

export const OwnerTenantRequestsTab: React.FC<OwnerTenantRequestsTabProps> = ({
  activeTypeFilter,
  setActiveTypeFilter,
  typeCounts,
  activeRequestFilter,
  setActiveRequestFilter,
  computedRequestCounts,
  requestSearchQuery,
  setRequestSearchQuery,
  filteredRequests,
  onRequestAction,
  onUpdateStatus,
  onReviewIdProof,
  onOpenDoc,
  onAllotRoom,
  t,
}) => {
  return (
    <View>
      {/* 1. HORIZONTALLY SCROLLABLE REQUEST TYPE FILTERS */}
      <RequestTypeFilterChips
        activeTypeFilter={activeTypeFilter}
        typeCounts={typeCounts}
        onSelectTypeFilter={setActiveTypeFilter}
      />

      {/* 2. 4 REQUEST STATUS SUMMARY CARDS (ALL, PENDING, APPROVED, REJECTED) */}
      <RequestStatusCardsRow
        activeFilter={activeRequestFilter}
        counts={computedRequestCounts}
        onSelectFilter={setActiveRequestFilter}
      />

      {/* 3. REQUESTS LIST & SEARCH */}
      <View style={issueStyles.historySection}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <View>
            <Text style={issueStyles.historyTitle}>
              {activeTypeFilter === 'All Requests'
                ? t('all_requests') || 'All Requests'
                : t(activeTypeFilter) || activeTypeFilter}
            </Text>
            <Text style={{ fontSize: 11, color: '#64748B', marginTop: 1 }}>
              Showing {filteredRequests.length} of {computedRequestCounts.all} requests
            </Text>
          </View>
        </View>

        {/* SEARCH INPUT */}
        <TextInput
          value={requestSearchQuery}
          onChangeText={setRequestSearchQuery}
          placeholder={
            t('search_requests_placeholder_owner') ||
            'Search by tenant name, phone, property, room...'
          }
          placeholderTextColor="#94A3B8"
          style={issueStyles.searchBox}
        />

        {/* REQUESTS LIST OR EMPTY STATE */}
        {filteredRequests.length === 0 ? (
          <EmptyState
            imageSource={require('../../../../../../assets/images/empty_issues.png')}
            title={t('no_requests_found') || 'No Requests Found'}
            subtitle={`No requests match your selected filter (${t(activeTypeFilter) || activeTypeFilter} - ${t(activeRequestFilter) || activeRequestFilter} Status).`}
            actionLabel={
              activeRequestFilter !== 'All' ||
              activeTypeFilter !== 'All Requests' ||
              requestSearchQuery.trim() !== ''
                ? t('reset_all_filters') || 'Reset All Filters'
                : undefined
            }
            onAction={() => {
              setActiveRequestFilter('All');
              setActiveTypeFilter('All Requests');
              setRequestSearchQuery('');
            }}
            compact
          />
        ) : (
          <View>
            {filteredRequests.map((request) => {
              const isNewJoining =
                request.type === 'New Tenant Joining' ||
                request.category === 'New Tenant Joining';

              if (isNewJoining) {
                return (
                  <NewTenantJoiningCard
                    key={request.id}
                    request={request}
                    onRequestAction={onRequestAction}
                    onUpdateStatus={onUpdateStatus}
                    onReviewIdProof={onReviewIdProof}
                    onAllotRoom={onAllotRoom}
                  />
                );
              }

              return (
                <ExistingTenantCard
                  key={request.id}
                  request={request}
                  onRequestAction={onRequestAction}
                  onOpenDoc={onOpenDoc}
                  onUpdateStatus={onUpdateStatus}
                  onVerifyIdProof={onReviewIdProof}
                />
              );
            })}
          </View>
        )}
      </View>
    </View>
  );
};
