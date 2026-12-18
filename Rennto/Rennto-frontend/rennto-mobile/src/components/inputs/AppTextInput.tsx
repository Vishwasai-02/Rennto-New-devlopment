import React from 'react';
import { TextInput, TextInputProps } from 'react-native';
import { colors } from '../../theme';

export function AppTextInput(props: TextInputProps) {
  return (
    <TextInput
      placeholderTextColor="#9AA69F"
      autoCapitalize="none"
      {...props}
      style={[
        {
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.white,
          borderRadius: 14,
          paddingHorizontal: 14,
          paddingVertical: 14,
          fontSize: 15,
          color: colors.ink,
        },
        props.style,
      ]}
    />
  );
}

export default AppTextInput;
