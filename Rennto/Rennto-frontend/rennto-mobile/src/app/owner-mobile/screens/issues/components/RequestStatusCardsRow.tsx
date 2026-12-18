import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { issueStyles } from '../css/IssuesScreen.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';

export type TenantRequestFilter = 'All' | 'Pending' | 'Approved' | 'Rejected';

interface RequestStatusCardsRowProps {
  activeFilter: TenantRequestFilter;
  counts: {
    all: number;
    pending: number;
    approved: number;
    rejected: number;
  };
  onSelectFilter: (filter: TenantRequestFilter) => void;
}

interface RequestCardConfig {
  key: TenantRequestFilter;
  label: string;
  countKey: 'all' | 'pending' | 'approved' | 'rejected';
  bgColor: string;
  borderColor: string;
  numberColor: string;
  textColor: string;
}

const CARDS_CONFIG: RequestCardConfig[] = [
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
    key: 'Approved',
    label: 'Approved',
    countKey: 'approved',
    bgColor: '#F0FDF4',
    borderColor: '#22C55E',
    numberColor: '#16A34A',
    textColor: '#16A34A',
  },
  {
    key: 'Rejected',
    label: 'Rejected',
    countKey: 'rejected',
    bgColor: '#FEF2F2',
    borderColor: '#EF4444',
    numberColor: '#DC2626',
    textColor: '#DC2626',
  },
];

export const RequestStatusCardsRow: React.FC<RequestStatusCardsRowProps> = ({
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

export default RequestStatusCardsRow;

