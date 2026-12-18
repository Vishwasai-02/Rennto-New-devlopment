import React from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { EmptyState } from '../../../../../components/common/EmptyState';
import { IssueItemCard } from './IssueItemCard';
import { StatusCardsRow } from './StatusCardsRow';
import { IssueFilter } from '../domain/issues.types';
import { issueStyles } from '../css/IssuesScreen.styles';

export interface OwnerMaintenanceIssuesTabProps {
  activeIssueFilter: IssueFilter;
  setActiveIssueFilter: (filter: IssueFilter) => void;
  computedIssueCounts: { all: number; pending: number; inProgress: number; completed: number };
  issueSearchQuery: string;
  setIssueSearchQuery: (query: string) => void;
  filteredIssues: any[];
  onUpdateStatus: (id: string, status: any) => void;
  t: (key: string) => string;
}

export const OwnerMaintenanceIssuesTab: React.FC<OwnerMaintenanceIssuesTabProps> = ({
  activeIssueFilter,
  setActiveIssueFilter,
  computedIssueCounts,
  issueSearchQuery,
  setIssueSearchQuery,
  filteredIssues,
  onUpdateStatus,
  t,
}) => {
  return (
    <View>
      {/* 4 STATUS CARDS ROW (ALL, PENDING, IN PROGRESS, COMPLETED) */}
      <StatusCardsRow
        activeFilter={activeIssueFilter}
        counts={computedIssueCounts}
        onSelectFilter={setActiveIssueFilter}
      />

      {/* ISSUES LIST & SEARCH */}
      <View style={issueStyles.historySection}>
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: 12,
          }}
        >
          <Text style={issueStyles.historyTitle}>
            {t('maintenance_issues') || 'Maintenance Issues'}
          </Text>
        </View>

        {/* SEARCH INPUT */}
        <TextInput
          value={issueSearchQuery}
          onChangeText={setIssueSearchQuery}
          placeholder={t('search_issues_placeholder') || 'Search issues by name, room, title...'}
          placeholderTextColor="#94A3B8"
          style={issueStyles.searchBox}
        />

        {/* ISSUES LIST OR EMPTY STATE */}
        {filteredIssues.length === 0 ? (
          <EmptyState
            imageSource={require('../../../../../../assets/images/empty_issues.png')}
            title={t('no_issues_found') || 'No Maintenance Issues'}
            subtitle={
              issueSearchQuery.trim()
                ? t('no_issues_search_criteria') || 'No reported issues match your search criteria.'
                : t('no_pending_complaints') ||
                  'No pending maintenance or repair complaints reported for this property.'
            }
            compact
          />
        ) : (
          <View>
            {filteredIssues.map((issue) => (
              <IssueItemCard
                key={issue.id}
                issue={issue}
                onUpdateStatus={onUpdateStatus}
              />
            ))}
          </View>
        )}
      </View>
    </View>
  );
};
