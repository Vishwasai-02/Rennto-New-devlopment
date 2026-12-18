import React from 'react';
import { ActivityIndicator, View, Text } from 'react-native';
import { colors } from '../../theme';

export function AppLoadingSpinner({ label }: { label?: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 }}>
      <ActivityIndicator size="large" color={colors.green} />
      {label ? <Text style={{ color: colors.muted, fontSize: 13 }}>{label}</Text> : null}
    </View>
  );
}

export default AppLoadingSpinner;
