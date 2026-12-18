import React, { useState } from 'react';
import { View, Text, TextInput, TextInputProps, StyleSheet } from 'react-native';

export interface SearchInputFieldProps extends TextInputProps {
  placeholder?: string;
  placeholderTextColor?: string;
  containerStyle?: any;
}

export function SearchInputField({
  placeholder,
  placeholderTextColor = '#94A3B8',
  value,
  style,
  containerStyle,
  onFocus,
  onBlur,
  ...rest
}: SearchInputFieldProps) {
  const [isFocused, setIsFocused] = useState(false);
  const showPlaceholder = (!value || value.length === 0) && !!placeholder;

  return (
    <View style={[styles.container, containerStyle]}>
      {showPlaceholder && (
        <Text
          pointerEvents="none"
          numberOfLines={1}
          style={[
            styles.placeholderText,
            {
              color: placeholderTextColor,
              opacity: isFocused ? 0.65 : 1,
            },
          ]}
        >
          {placeholder}
        </Text>
      )}
      <TextInput
        {...rest}
        value={value}
        style={[styles.input, style]}
        textAlign="center"
        textAlignVertical="center"
        placeholder="" // Keeps native placeholder empty to ensure Android centers the cursor line in the middle
        onFocus={(e) => {
          setIsFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setIsFocused(false);
          onBlur?.(e);
        }}
      />
    </View>
  );
}

// Re-export alias in case any legacy code references CenteredTextInput
export const CenteredTextInput = SearchInputField;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    width: '100%',
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
    position: 'relative',
  },
  placeholderText: {
    position: 'absolute',
    textAlign: 'center',
    fontSize: 15,
    fontWeight: '600',
    zIndex: 1,
    alignSelf: 'center',
    paddingHorizontal: 8,
  },
  input: {
    width: '100%',
    height: '100%',
    textAlign: 'center',
    textAlignVertical: 'center',
    paddingVertical: 0,
    paddingHorizontal: 8,
    margin: 0,
    zIndex: 2,
  },
});
