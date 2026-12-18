import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { IssueFilter, IssueStatusCardConfig } from '../domain/issues.types';
import { issueStyles } from '../css/IssuesScreen.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface StatusCardsRowProps {
  activeFilter: IssueFilter;
  counts: {
    all: number;
    pending: number;
    inProgress: number;
    completed: number;
  };
  onSelectFilter: (filter: IssueFilter) => void;
}

const CARDS_CONFIG: IssueStatusCardConfig[] = [
  {
    key: 'All',
    label: 'All',
    countKey: 'all',
    bgColor: '#6D28D9',
    borderColor: '#6D28D9',
    numberColor: '#FFFFFF',
    textColor: '#FFFFFF',
  },
  {
    key: 'Pending',
    label: 'Pending',
    countKey: 'pending',
    bgColor: '#FFF7ED',
    borderColor: '#F59E0B',
    numberColor: '#D97706',
    textColor: '#D97706',
  },
  {
    key: 'In Progress',
    label: 'In Progress',
    countKey: 'inProgress',
    bgColor: '#EFF6FF',
    borderColor: '#3B82F6',
    numberColor: '#2563EB',
    textColor: '#2563EB',
  },
  {
    key: 'Completed',
    label: 'Completed',
    countKey: 'completed',
    bgColor: '#F0FDF4',
    borderColor: '#22C55E',
    numberColor: '#16A34A',
    textColor: '#16A34A',
  },
];

export const StatusCardsRow: React.FC<StatusCardsRowProps> = ({
  activeFilter,
  counts,
  onSelectFilter,
}) => {
  const { t } = useLanguage();
  return (
    <View style={issueStyles.cardsRow}>
      {CARDS_CONFIG.map((card) => {
        const isSelected = activeFilter === card.key;
        const count = counts[card.countKey] || 0;
        const localizedLabel = t(card.label) || card.label;

        return (
          <TouchableOpacity
            key={card.key}
            onPress={() => onSelectFilter(card.key)}
            activeOpacity={0.8}
            style={[
              issueStyles.statusCard,
              {
                backgroundColor: card.bgColor,
                borderColor: card.borderColor,
                opacity: isSelected ? 1 : 0.85,
              },
              isSelected && issueStyles.statusCardActive,
            ]}
          >
            <Text style={[issueStyles.statusNumber, { color: card.numberColor }]}>
              {count}
            </Text>
            <Text style={[issueStyles.statusLabel, { color: card.textColor }]}>
              {localizedLabel}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
};

export default StatusCardsRow;
