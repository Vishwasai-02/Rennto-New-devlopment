import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, Card, Heading, Screen, Pill } from '../../../../components/UI';
import { colors } from '../../../../theme';

export interface TenantRentScreenProps {
  navigation?: any;
}

export function TenantRentScreen({ navigation }: TenantRentScreenProps) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: 8, paddingBottom: 28 }}>
        <Text onPress={() => navigation?.goBack?.()} style={{ color: colors.green, fontWeight: '800', marginBottom: 18 }}>
          â† Back
        </Text>
        <Heading title="Rent Payment" subtitle="Pay monthly rent, electricity and maintenance dues." />
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>Current Rent Invoice</Text>
            <Pill label="Active" tone="green" />
          </View>
          <Text style={{ fontSize: 13, color: colors.muted, marginTop: 10 }}>
            View breakdown of room rent and utility charges.
          </Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

export default TenantRentScreen;
