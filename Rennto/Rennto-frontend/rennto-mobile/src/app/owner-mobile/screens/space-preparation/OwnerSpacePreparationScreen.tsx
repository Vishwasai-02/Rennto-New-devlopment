import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, Card, Heading, Screen, Pill } from '../../../../components/UI';
import { colors } from '../../../../theme';

export interface OwnerSpacePreparationScreenProps {
  navigation?: any;
}

export function OwnerSpacePreparationScreen({ navigation }: OwnerSpacePreparationScreenProps) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: 8, paddingBottom: 28 }}>
        <Text onPress={() => navigation?.goBack?.()} style={{ color: colors.green, fontWeight: '800', marginBottom: 18 }}>
          â† Back
        </Text>
        <Heading title="Space Preparation" subtitle="Turnover cleaning and room prep for new move-ins." />
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>Inspection & Deep Clean</Text>
            <Pill label="Active" tone="green" />
          </View>
          <Text style={{ fontSize: 13, color: colors.muted, marginTop: 10 }}>
            Ready vacated spaces for next tenant check-in.
          </Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

export default OwnerSpacePreparationScreen;
