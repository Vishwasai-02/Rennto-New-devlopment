import React from 'react';
import { ScrollView, Text, View } from 'react-native';
import { Button, Card, Heading, Screen, Pill } from '../../../../components/UI';
import { colors } from '../../../../theme';

export interface OwnerVisitorsScreenProps {
  navigation?: any;
}

export function OwnerVisitorsScreen({ navigation }: OwnerVisitorsScreenProps) {
  return (
    <Screen>
      <ScrollView contentContainerStyle={{ paddingTop: 8, paddingBottom: 28 }}>
        <Text onPress={() => navigation?.goBack?.()} style={{ color: colors.green, fontWeight: '800', marginBottom: 18 }}>
          â† Back
        </Text>
        <Heading title="Visitor Approvals" subtitle="Guest log, gate passes and overnight visitor rules." />
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontSize: 16, fontWeight: '800', color: colors.ink }}>Visitor Check-ins</Text>
            <Pill label="Active" tone="green" />
          </View>
          <Text style={{ fontSize: 13, color: colors.muted, marginTop: 10 }}>
            Review visitor requests and entry logs.
          </Text>
        </Card>
      </ScrollView>
    </Screen>
  );
}

export default OwnerVisitorsScreen;
