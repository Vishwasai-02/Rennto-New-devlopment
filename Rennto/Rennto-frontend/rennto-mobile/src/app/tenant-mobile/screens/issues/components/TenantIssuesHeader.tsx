import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Feather } from '@expo/vector-icons';
import styles from '../TenantIssuesScreen.styles';
import { useLanguage } from '../../../../../utils/LanguageContext';

interface TenantIssuesHeaderProps {
  onBack: () => void;
  onOpenCreateModal: () => void;
}

export const TenantIssuesHeader: React.FC<TenantIssuesHeaderProps> = ({
  onBack,
  onOpenCreateModal,
}) => {
  const { t } = useLanguage();

  return (
    <View style={styles.header}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableOpacity
          onPress={onBack}
          style={{ marginRight: 12, padding: 4 }}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Feather name="arrow-left" size={24} color="#1E293B" />
        </TouchableOpacity>
        <View>
          <Text style={styles.workspaceLabel}>WORKSPACE</Text>
          <Text style={styles.screenTitle}>{t('issues_title') || 'Issue Tracker'}</Text>
        </View>
      </View>
      <TouchableOpacity
        style={styles.newIssueBtn}
        activeOpacity={0.85}
        onPress={onOpenCreateModal}
      >
        <Feather name="plus" size={16} color="#FFFFFF" style={{ marginRight: 4 }} />
        <Text style={styles.newIssueBtnText}>{t('new_ticket') || 'New Issue'}</Text>
      </TouchableOpacity>
    </View>
  );
};
