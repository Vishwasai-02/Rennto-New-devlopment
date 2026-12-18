import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface IconProps {
  size?: number;
  color?: string;
}

export function LocationPinIcon({ size = 18, color = '#FFFFFF' }: IconProps) {
  return <Ionicons name="location-outline" size={size} color={color} />;
}

export function BellIcon({ size = 18, color = '#FFFFFF' }: IconProps) {
  return <Ionicons name="notifications-outline" size={size} color={color} />;
}

export function SearchIcon({ size = 18, color = '#6B7280' }: IconProps) {
  return <Ionicons name="search" size={size} color={color} />;
}

export function FilterSlidersIcon({ size = 18, color = '#6366F1' }: IconProps) {
  return <Ionicons name="options-outline" size={size} color={color} />;
}

export function CloseIcon({ size = 18, color = '#1F2937' }: IconProps) {
  return <Ionicons name="close" size={size} color={color} />;
}

export function ChevronDownIcon({ size = 16, color = '#6B7280' }: IconProps) {
  return <Ionicons name="chevron-down" size={size} color={color} />;
}

export function TargetIcon({ size = 18, color = '#6B7280' }: IconProps) {
  return <Ionicons name="locate-outline" size={size} color={color} />;
}

export function GridIcon({ size = 20, color = '#6366F1' }: IconProps) {
  return <Ionicons name="apps" size={size} color={color} />;
}

export function BedIcon({ size = 20, color = '#6B7280' }: IconProps) {
  return <Ionicons name="bed-outline" size={size} color={color} />;
}

export function BuildingIcon({ size = 20, color = '#6B7280' }: IconProps) {
  return <Ionicons name="business-outline" size={size} color={color} />;
}

export function ShopIcon({ size = 20, color = '#6B7280' }: IconProps) {
  return <Ionicons name="storefront-outline" size={size} color={color} />;
}

export function WifiIcon({ size = 16, color = '#6366F1' }: IconProps) {
  return <Ionicons name="wifi-outline" size={size} color={color} />;
}

export function ParkingIcon({ size = 16, color = '#4B5563' }: IconProps) {
  return (
    <View
      style={[
        styles.circleBorder,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: color,
        },
      ]}
    >
      <Text style={{ fontSize: size * 0.65, fontWeight: '800', color, lineHeight: size * 0.85 }}>
        P
      </Text>
    </View>
  );
}

export function AcIcon({ size = 16, color = '#4B5563' }: IconProps) {
  return <Ionicons name="snow-outline" size={size} color={color} />;
}

export function GymIcon({ size = 16, color = '#4B5563' }: IconProps) {
  return <Ionicons name="barbell-outline" size={size} color={color} />;
}

export function SecurityIcon({ size = 16, color = '#4B5563' }: IconProps) {
  return <Ionicons name="shield-checkmark-outline" size={size} color={color} />;
}

export function LaundryIcon({ size = 16, color = '#4B5563' }: IconProps) {
  return <Ionicons name="shirt-outline" size={size} color={color} />;
}

export function PowerIcon({ size = 16, color = '#4B5563' }: IconProps) {
  return <Ionicons name="flash-outline" size={size} color={color} />;
}

export function ElevatorIcon({ size = 16, color = '#4B5563' }: IconProps) {
  return <Ionicons name="swap-vertical-outline" size={size} color={color} />;
}

export function CctvIcon({ size = 16, color = '#4B5563' }: IconProps) {
  return <Ionicons name="videocam-outline" size={size} color={color} />;
}

export function SortArrowsIcon({ size = 18, color = '#6366F1' }: IconProps) {
  return <Ionicons name="swap-vertical-outline" size={size} color={color} />;
}

export function ResetArrowIcon({ size = 18, color = '#6366F1' }: IconProps) {
  return <Ionicons name="reload-outline" size={size} color={color} />;
}

export function HomeTabIcon({ size = 22, color = '#6366F1' }: IconProps) {
  return <Ionicons name="home" size={size} color={color} />;
}

export function SearchTabIcon({ size = 22, color = '#9CA3AF' }: IconProps) {
  return <Ionicons name="search" size={size} color={color} />;
}

export function BookingsTabIcon({ size = 22, color = '#9CA3AF' }: IconProps) {
  return <Ionicons name="calendar" size={size} color={color} />;
}

export function RentTabIcon({ size = 22, color = '#9CA3AF' }: IconProps) {
  return <Ionicons name="wallet" size={size} color={color} />;
}

export function ProfileTabIcon({ size = 22, color = '#9CA3AF' }: IconProps) {
  return <Ionicons name="person" size={size} color={color} />;
}

export function IssuesTabIcon({ size = 22, color = '#9CA3AF' }: IconProps) {
  return <Ionicons name="alert-circle" size={size} color={color} />;
}

export function PaymentsTabIcon({ size = 22, color = '#9CA3AF' }: IconProps) {
  return <Ionicons name="card" size={size} color={color} />;
}

const styles = StyleSheet.create({
  circleBorder: {
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
