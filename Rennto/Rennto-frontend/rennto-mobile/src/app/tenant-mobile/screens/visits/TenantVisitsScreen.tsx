import React from 'react';
import { ScrollView, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../../../components/common/EmptyState';
import { Screen, Heading } from '../../../../components/UI';
import { useLanguage } from '../../../../utils/LanguageContext';

export interface TenantVisitsScreenProps {
  navigation?: any;
}

export function TenantVisitsScreen({ navigation }: TenantVisitsScreenProps) {
  const { t } = useLanguage();
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: 8, paddingBottom: 28, flexGrow: 1, justifyContent: 'center' }}>
        <TouchableOpacity
          onPress={() => navigation?.goBack?.()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 18 }}
        >
          <Ionicons name="arrow-back" size={20} color="#7C3AED" />
          <Text style={{ color: '#7C3AED', fontWeight: '700', fontSize: 14 }}>{t('back')}</Text>
        </TouchableOpacity>
        <Heading title={t('scheduled_visits_title')} subtitle={t('scheduled_visits_subtitle')} />
        <EmptyState
          imageSource={require('../../../../../assets/images/searching_properties_empty.png')}
          title={t('no_scheduled_visits')}
          subtitle={t('no_scheduled_visits_empty_desc')}
          actionLabel={t('browse_hostels_btn')}
          onAction={() => navigation?.navigate?.('Hostels')}
        />
      </ScrollView>
    </Screen>
  );
}

export default TenantVisitsScreen;
