import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, Card, Heading, Screen, Pill } from '../../../../components/UI';
import { colors } from '../../../../theme';

export interface OwnerSharedOccupancyScreenProps {
  navigation?: any;
}

export function OwnerSharedOccupancyScreen({ navigation }: OwnerSharedOccupancyScreenProps) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: 8, paddingBottom: 28 }}>
        <Text onPress={() => navigation?.goBack?.()} style={{ color: colors.green, fontWeight: '800', marginBottom: 18 }}>
          â† Back
        </Text>
        <Heading title="Shared Occupancy" subtitle="Manage shared rooms and flatmate allocations." />
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>Room Sharing</Text>
            <Pill label="Active" tone="green" />
          </View>
          <Text style={{ fontSize: 13, color: colors.muted, marginTop: 10 }}>
            Allocate beds and balance tenant preferences.
          </Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

export default OwnerSharedOccupancyScreen;
