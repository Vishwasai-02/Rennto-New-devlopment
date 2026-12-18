import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import styles from '../TenantIssuesScreen.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { IssueFilter } from '../domain/issues.types';

interface TenantIssuesStatsCardsProps {
  totalCount: number;
  highCount: number;
  resolvedCount: number;
  activeFilter?: IssueFilter;
  onSelectFilter?: (filter: IssueFilter) => void;
}

export const TenantIssuesStatsCards: React.FC<TenantIssuesStatsCardsProps> = ({
  totalCount,
  highCount,
  resolvedCount,
  activeFilter = 'All',
  onSelectFilter,
}) => {
  const { t } = useLanguage();

  return (
    <View style={styles.statsRow}>
      {/* Card 1: Total Issues */}
      <TouchableOpacity
        style={[
          styles.statCard,
          activeFilter === 'All' && { borderColor: '#6D28D9', borderWidth: 1.5 },
        ]}
        activeOpacity={0.75}
        onPress={() => onSelectFilter?.('All')}
      >
        <Text style={styles.statValue}>{totalCount}</Text>
        <Text style={styles.statLabel}>{t('total_issues')?.toUpperCase() || 'TOTAL ISSUES'}</Text>
      </TouchableOpacity>

      {/* Card 2: High Severity */}
      <TouchableOpacity
        style={[
          styles.statCard,
          styles.statCardHigh,
          activeFilter === 'High' && { borderColor: '#EF4444', borderWidth: 1.5 },
        ]}
        activeOpacity={0.75}
        onPress={() => onSelectFilter?.('High')}
      >
        <View style={styles.redBar} />
        <View style={styles.statCardInner}>
          <Text style={styles.statValue}>{highCount}</Text>
          <Text style={styles.statLabel}>{t('high_priority')?.toUpperCase() || 'HIGH SEVERITY'}</Text>
        </View>
      </TouchableOpacity>

      {/* Card 3: Resolved */}
      <TouchableOpacity
        style={[
          styles.statCard,
          styles.statCardResolved,
          activeFilter === 'Resolved' && { borderColor: '#10B981', borderWidth: 1.5 },
        ]}
        activeOpacity={0.75}
        onPress={() => onSelectFilter?.('Resolved')}
      >
        <View style={styles.greenBar} />
        <View style={styles.statCardInner}>
          <Text style={styles.statValue}>{resolvedCount}</Text>
          <Text style={styles.statLabel}>{t('resolved')?.toUpperCase() || 'RESOLVED'}</Text>
        </View>
      </TouchableOpacity>
    </View>
  );
};
