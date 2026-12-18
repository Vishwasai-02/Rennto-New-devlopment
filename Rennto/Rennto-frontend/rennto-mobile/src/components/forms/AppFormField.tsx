import React from 'react';
import { View, Text, ViewStyle } from 'react-native';
import { colors } from '../../theme';

export interface AppFormFieldProps {
  label: string;
  children: React.ReactNode;
  error?: string;
  style?: ViewStyle;
}

export function AppFormField({ label, children, error, style }: AppFormFieldProps) {
  return (
    <View style={[{ gap: 7, marginBottom: 15 }, style]}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.ink }}>{label}</Text>
      {children}
      {error ? <Text style={{ fontSize: 12, color: colors.red }}>{error}</Text> : null}
    </View>
  );
}

export default AppFormField;
