import React from 'react';
import { View, Text } from 'react-native';
import { colors } from '../../theme';

export interface AppBadgeProps {
  label: string;
  tone?: 'green' | 'amber' | 'red' | 'blue' | 'gray';
}

export function AppBadge({ label, tone = 'green' }: AppBadgeProps) {
  const map: Record<string, [string, string]> = {
    green: [colors.mint, colors.green],
    amber: [colors.amberBg, colors.amber],
    red: [colors.redBg, colors.red],
    blue: [colors.blueBg, colors.blue],
    gray: ['#EEF1EF', colors.muted],
  };
  const [bg, fg] = map[tone] || map.green;
  return (
    <View style={{ alignSelf: 'flex-start', borderRadius: 30, paddingHorizontal: 10, paddingVertical: 5, backgroundColor: bg }}>
      <Text style={{ fontSize: 11, fontWeight: '700', color: fg }}>{label}</Text>
    </View>
  );
}

export default AppBadge;
