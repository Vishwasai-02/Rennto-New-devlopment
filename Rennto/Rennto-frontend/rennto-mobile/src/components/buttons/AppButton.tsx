import React from 'react';
import { Pressable, Text, ViewStyle, TextStyle } from 'react-native';
import { colors } from '../../theme';

export interface AppButtonProps {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export function AppButton({ title, onPress, secondary = false, style, textStyle }: AppButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        {
          backgroundColor: secondary ? colors.white : colors.green,
          borderWidth: secondary ? 1 : 0,
          borderColor: colors.border,
          minHeight: 48,
          paddingVertical: 14,
          paddingHorizontal: 18,
          borderRadius: 14,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text style={[{ color: secondary ? colors.ink : colors.white, fontSize: 15, fontWeight: '700' }, textStyle]}>
        {title}
      </Text>
    </Pressable>
  );
}

export default AppButton;
