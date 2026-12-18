import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RequestTypeFilterTab } from '../../../../../context/TenantRequestsContext';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface RequestTypeFilterChipsProps {
  activeTypeFilter: RequestTypeFilterTab;
  typeCounts: {
    allRequests: number;
    newTenantJoining: number;
    existingTenant: number;
    roomChange: number;
    tenantShifting: number;
    vacateHostel: number;
  };
  onSelectTypeFilter: (tab: RequestTypeFilterTab) => void;
}

interface FilterChipItem {
  id: RequestTypeFilterTab;
  label: string;
  countKey: keyof RequestTypeFilterChipsProps['typeCounts'];
  icon: keyof typeof Ionicons.glyphMap;
}

const FILTER_ITEMS: FilterChipItem[] = [
  { id: 'All Requests', label: 'All Requests', countKey: 'allRequests', icon: 'apps-outline' },
  { id: 'New Tenant Joining', label: 'New Tenant Joining', countKey: 'newTenantJoining', icon: 'person-add-outline' },
  { id: 'Existing Tenant', label: 'Existing Tenant', countKey: 'existingTenant', icon: 'people-outline' },
  { id: 'Room Change', label: 'Room Change', countKey: 'roomChange', icon: 'bed-outline' },
  { id: 'Vacate Hostel', label: 'Vacate Hostel', countKey: 'vacateHostel', icon: 'exit-outline' },
];

export const RequestTypeFilterChips: React.FC<RequestTypeFilterChipsProps> = ({
  activeTypeFilter,
  typeCounts,
  onSelectTypeFilter,
}) => {
  const { t } = useLanguage();
  return (
    <View style={styles.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {FILTER_ITEMS.map((item) => {
          const isActive = activeTypeFilter === item.id;
          const count = typeCounts[item.countKey] || 0;
          const localizedLabel = t(item.id) || t(item.label) || item.label;

          return (
            <TouchableOpacity
              key={item.id}
              activeOpacity={0.75}
              onPress={() => onSelectTypeFilter(item.id)}
              style={[
                styles.chip,
                isActive ? styles.chipActive : styles.chipInactive,
              ]}
            >
              <Ionicons
                name={item.icon}
                size={14}
                color={isActive ? '#FFFFFF' : '#64748B'}
                style={{ marginRight: 5 }}
              />
              <Text
                style={[
                  styles.chipText,
                  isActive ? styles.chipTextActive : styles.chipTextInactive,
                ]}
              >
                {localizedLabel}
              </Text>

              {/* Count Badge */}
              {count > 0 && (
                <View
                  style={[
                    styles.badge,
                    isActive ? styles.badgeActive : styles.badgeInactive,
                  ]}
                >
                  <Text
                    style={[
                      styles.badgeText,
                      isActive ? styles.badgeTextActive : styles.badgeTextInactive,
                    ]}
                  >
                    {count}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 10,
  },
  scrollContent: {
    paddingHorizontal: 16,
    gap: 8,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 7,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipActive: {
    backgroundColor: '#7C3AED',
    borderColor: '#7C3AED',
    shadowColor: '#7C3AED',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  chipInactive: {
    backgroundColor: '#FFFFFF',
    borderColor: '#E2E8F0',
  },
  chipText: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  chipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  chipTextInactive: {
    color: '#475569',
  },
  badge: {
    marginLeft: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 10,
    minWidth: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.28)',
  },
  badgeInactive: {
    backgroundColor: '#F1F5F9',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
  },
  badgeTextActive: {
    color: '#FFFFFF',
  },
  badgeTextInactive: {
    color: '#64748B',
  },
});

