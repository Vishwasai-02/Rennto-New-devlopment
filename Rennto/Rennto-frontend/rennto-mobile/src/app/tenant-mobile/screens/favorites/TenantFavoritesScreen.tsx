import React from 'react';
import { ScrollView, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { EmptyState } from '../../../../components/common/EmptyState';
import { Screen, Heading } from '../../../../components/UI';

export interface TenantFavoritesScreenProps {
  navigation?: any;
}

export function TenantFavoritesScreen({ navigation }: TenantFavoritesScreenProps) {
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
        <Heading title="Saved Properties" subtitle="Shortlisted hostels, flats and commercial units." />
        <EmptyState
          imageSource={require('../../../../../assets/images/searching_properties_empty.png')}
          title="No Saved Properties"
          subtitle="You haven't added any properties to your wishlist yet. Tap the heart icon on any hostel card to save it."
          actionLabel="Explore Hostels"
          onAction={() => navigation?.navigate?.('Hostels')}
        />
      </ScrollView>
    </Screen>
  );
}

export default TenantFavoritesScreen;
