import React from 'react';
import { View, ViewStyle } from 'react-native';
import { colors } from '../../theme';

export interface AppCardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export function AppCard({ children, style }: AppCardProps) {
  return (
    <View
      style={[
        {
          backgroundColor: colors.white,
          borderRadius: 18,
          padding: 16,
          borderWidth: 1,
          borderColor: colors.border,
          marginBottom: 12,
        },
        style,
      ]}
    >
      {children}
    </View>
  );
}

export default AppCard;
