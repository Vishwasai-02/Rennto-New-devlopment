import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../../../../components/common/EmptyState';
import { TenantIssueItemCard } from '../../issues/components/TenantIssueItemCard';
import { TenantIssuesStatsCards } from '../../issues/components/TenantIssuesStatsCards';
import { IssueItem, IssueFilter } from '../../issues/domain/issues.types';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { styles as s } from '../TenantServiceDeskScreen.styles';

interface ServiceDeskIssuesTabProps {
  allIssues: IssueItem[];
  filteredIssues: IssueItem[];
  roomNo?: string;
  selectedIssueFilter: IssueFilter;
  setSelectedIssueFilter: (filter: IssueFilter) => void;
  onOpenCreateIssue: () => void;
  onReopenIssue?: (issueId: string) => void;
}

export const ServiceDeskIssuesTab: React.FC<ServiceDeskIssuesTabProps> = ({
  allIssues,
  filteredIssues,
  roomNo,
  selectedIssueFilter,
  setSelectedIssueFilter,
  onOpenCreateIssue,
  onReopenIssue,
}) => {
  const { t } = useLanguage();

  return (
    <View>
      {/* Stats Cards */}
      <TenantIssuesStatsCards
        totalCount={allIssues.length}
        highCount={allIssues.filter((i) => i.severity === 'High').length}
        resolvedCount={allIssues.filter((i) => i.status === 'Resolved').length}
        activeFilter={selectedIssueFilter}
        onSelectFilter={setSelectedIssueFilter}
      />

      {/* Raise Issue Primary Button */}
      <TouchableOpacity
        style={s.primaryActionButton}
        onPress={onOpenCreateIssue}
        activeOpacity={0.88}
      >
        <Ionicons name="add-circle" size={19} color="#FFFFFF" />
        <Text style={s.primaryActionButtonText}>
          {t('report_new_issue') || t('raise_complaint') || 'Report New Issue'}
        </Text>
      </TouchableOpacity>

      {/* Severity Filter Chips */}
      <View style={s.sectionRow}>
        <Text style={s.sectionTitle}>
          {t('complaints_repairs') || 'Complaints & Repairs'}
        </Text>
        {Boolean(roomNo) && (
          <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '500' }}>
            {t('room') || 'Room'} {roomNo}
          </Text>
        )}
      </View>

      <View style={s.filtersRow}>
        {(['All', 'High', 'Medium', 'Low', 'Resolved'] as IssueFilter[]).map((filter) => {
          const active = selectedIssueFilter === filter;
          const label =
            filter === 'All'
              ? t('cat_all') || 'All'
              : filter === 'High'
              ? t('filter_high') || 'High'
              : filter === 'Medium'
              ? t('filter_medium') || 'Medium'
              : filter === 'Low'
              ? t('filter_low') || 'Low'
              : t('resolved') || 'Resolved';
          return (
            <TouchableOpacity
              key={filter}
              style={[s.filterChip, active && s.filterChipActive]}
              onPress={() => setSelectedIssueFilter(filter)}
              activeOpacity={0.8}
            >
              <Text style={[s.filterChipText, active && s.filterChipTextActive]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Issues List or Empty State */}
      {filteredIssues.length === 0 ? (
        <EmptyState
          imageSource={require('../../../../../../assets/images/empty_issues.png')}
          title={t('all_caught_up') || 'All Caught Up!'}
          subtitle={
            selectedIssueFilter === 'All'
              ? t('no_issues_found') ||
                'No maintenance complaints reported. Everything looks good in your room!'
              : `No ${selectedIssueFilter} priority issues found.`
          }
          compact
        />
      ) : (
        <View>
          {filteredIssues.map((issue) => (
            <TenantIssueItemCard
              key={issue.id}
              item={issue}
              onReopen={onReopenIssue}
            />
          ))}
        </View>
      )}
    </View>
  );
};
