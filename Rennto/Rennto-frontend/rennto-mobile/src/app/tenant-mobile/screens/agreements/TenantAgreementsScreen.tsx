import React from 'react';
import { ScrollView, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../../../components/common/EmptyState';
import { Screen, Heading } from '../../../../components/UI';

export interface TenantAgreementsScreenProps {
  navigation?: any;
}

export function TenantAgreementsScreen({ navigation }: TenantAgreementsScreenProps) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: 8, paddingBottom: 28, flexGrow: 1, justifyContent: 'center' }}>
        <TouchableOpacity
          onPress={() => navigation?.goBack?.()}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 18 }}
        >
          <Ionicons name="arrow-back" size={20} color="#7C3AED" />
          <Text style={{ color: '#7C3AED', fontWeight: '700', fontSize: 14 }}>Back</Text>
        </TouchableOpacity>
        <Heading title="Rental Agreement" subtitle="Review lease terms, lock-in period and policies." />
        <EmptyState
          imageSource={require('../../../../../assets/images/empty_issues.png')}
          title="No Active Rental Agreements"
          subtitle="Your digital 11-month lease contract, terms, and signed policies will be available here once approved by the property owner."
        />
      </ScrollView>
    </Screen>
  );
}

export default TenantAgreementsScreen;
