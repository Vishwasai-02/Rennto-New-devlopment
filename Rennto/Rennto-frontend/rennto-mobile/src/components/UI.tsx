import React from 'react';
import { View, Text, Pressable, TextInput, ViewStyle } from 'react-native';
import { FocusAwareStatusBar } from './common/FocusAwareStatusBar';
import { colors } from '../theme';

export function Brand({ small = false }: { small?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 9 }}>
      <View
        style={{
          width: small ? 30 : 38,
          height: small ? 30 : 38,
          borderRadius: 12,
          backgroundColor: colors.green,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Text style={{ color: 'white', fontWeight: '900', fontSize: small ? 16 : 20 }}>r</Text>
      </View>
      <Text style={{ fontSize: small ? 19 : 24, fontWeight: '800', letterSpacing: -0.8, color: colors.ink }}>
        rennto
      </Text>
    </View>
  );
}

export function Button({
  title,
  onPress,
  secondary = false,
  style,
}: {
  title: string;
  onPress: () => void;
  secondary?: boolean;
  style?: ViewStyle;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={[
        {
          backgroundColor: secondary ? colors.white : colors.green,
          borderWidth: secondary ? 1 : 0,
          borderColor: colors.border,
          paddingVertical: 15,
          paddingHorizontal: 18,
          borderRadius: 15,
          alignItems: 'center',
          justifyContent: 'center',
        },
        style,
      ]}
    >
      <Text style={{ color: secondary ? colors.ink : colors.white, fontSize: 15, fontWeight: '700' }}>
        {title}
      </Text>
    </Pressable>
  );
}

export function Field({
  label,
  placeholder,
  secureTextEntry = false,
  value,
  onChangeText,
  keyboardType,
}: {
  label: string;
  placeholder: string;
  secureTextEntry?: boolean;
  value?: string;
  onChangeText?: (v: string) => void;
  keyboardType?: any;
}) {
  return (
    <View style={{ gap: 7, marginBottom: 15 }}>
      <Text style={{ fontSize: 13, fontWeight: '700', color: colors.ink }}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#9AA69F"
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize="none"
        style={{
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.white,
          borderRadius: 14,
          paddingHorizontal: 14,
          paddingVertical: 14,
          fontSize: 15,
          color: colors.ink,
        }}
      />
    </View>
  );
}

export function Screen({ children }: { children: React.ReactNode }) {
  return (
    <View style={{ flex: 1, backgroundColor: colors.paper, paddingHorizontal: 20, paddingTop: 12 }}>
      <FocusAwareStatusBar barStyle="dark-content" />
      {children}
    </View>
  );
}

export function Eyebrow({ children }: { children: React.ReactNode }) {
  return (
    <Text
      style={{
        fontSize: 11,
        letterSpacing: 1.4,
        textTransform: 'uppercase',
        fontWeight: '800',
        color: colors.green,
      }}
    >
      {children}
    </Text>
  );
}

export function Heading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={{ gap: 6, marginBottom: 22 }}>
      <Text style={{ fontSize: 27, lineHeight: 33, fontWeight: '800', letterSpacing: -0.8, color: colors.ink }}>
        {title}
      </Text>
      {subtitle ? (
        <Text style={{ fontSize: 14, lineHeight: 21, color: colors.muted }}>{subtitle}</Text>
      ) : null}
    </View>
  );
}

export function Card({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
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

export function Pill({
  label,
  tone = 'green',
}: {
  label: string;
  tone?: 'green' | 'amber' | 'red' | 'blue' | 'gray';
}) {
  const map: any = {
    green: [colors.mint, colors.green],
    amber: [colors.amberBg, colors.amber],
    red: [colors.redBg, colors.red],
    blue: [colors.blueBg, colors.blue],
    gray: ['#EEF1EF', colors.muted],
  };
  return (
    <View
      style={{
        alignSelf: 'flex-start',
        borderRadius: 30,
        paddingHorizontal: 10,
        paddingVertical: 5,
        backgroundColor: map[tone][0],
      }}
    >
      <Text style={{ fontSize: 11, fontWeight: '700', color: map[tone][1] }}>{label}</Text>
    </View>
  );
}
