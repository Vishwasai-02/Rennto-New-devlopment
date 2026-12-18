import React from 'react';
import { View, Text, Platform } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { issueStyles } from '../css/IssuesScreen.styles';

interface IssuesHeaderProps {
  title?: string;
  subtitle?: string;
}

export const IssuesHeader: React.FC<IssuesHeaderProps> = ({
  title,
  subtitle,
}) => {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const topPadding = insets.top + (Platform.OS === 'ios' ? 14 : 10);

  return (
    <LinearGradient
      colors={['#7C3AED', '#6D28D9', '#5B21B6']}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[issueStyles.headerGradient, { paddingTop: topPadding }]}
    >
      <Text style={issueStyles.headerTitle}>{title || t('service_desk_title')}</Text>
      <Text style={issueStyles.headerSubtitle}>
        {subtitle || t('manage_issues_tenant_requests')}
      </Text>
    </LinearGradient>
  );
};

export default IssuesHeader;
