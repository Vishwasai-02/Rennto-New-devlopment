import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "../OwnerAccountScreen.styles";

export const FinanceCard = ({ title, value, color, icon, bg, onLayout }: any) => (
  <View collapsable={false} onLayout={onLayout} style={[styles.financeCard, { backgroundColor: bg }]}>
    <View style={styles.financeHeader}>
      <View style={[styles.financeIcon, styles.financeIconWhite]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
    </View>
    <Text style={styles.financeTitle}>{title}</Text>
    <Text style={[styles.financeValue, { color }]}>{value}</Text>
  </View>
);

export const QuickActionBtn = ({ icon, label, color, bg, onPress, badgeCount }: any) => (
  <TouchableOpacity style={[styles.quickActionBtn, styles.quickActionBtnWhite]} onPress={onPress}>
    <View style={[styles.quickActionIcon, { backgroundColor: bg, position: 'relative' }]}>
      <Ionicons name={icon} size={26} color={color} />
      {typeof badgeCount === 'number' && badgeCount > 0 && (
        <View
          style={{
            position: 'absolute',
            top: -5,
            right: -5,
            minWidth: 18,
            height: 18,
            borderRadius: 9,
            backgroundColor: '#EF4444',
            alignItems: 'center',
            justifyContent: 'center',
            paddingHorizontal: 4,
            borderWidth: 1.5,
            borderColor: '#FFFFFF',
          }}
        >
          <Text style={{ color: '#FFFFFF', fontSize: 10, fontWeight: '800' }}>
            {badgeCount > 99 ? '99+' : badgeCount}
          </Text>
        </View>
      )}
    </View>
    <Text
      style={styles.quickActionLabel}
      numberOfLines={2}
      adjustsFontSizeToFit
      minimumFontScale={0.85}
    >
      {label}
    </Text>
  </TouchableOpacity>
);

export const SettingsRow = ({ icon, label, color, onPress, isLast }: any) => (
  <TouchableOpacity style={[styles.settingsRowItem, isLast && styles.settingsRowItemLast]} onPress={onPress}>
    <Ionicons name={icon} size={24} color={color} />
    <Text style={styles.settingsRowLabel}>{label}</Text>
    <Ionicons name="chevron-forward" size={20} color="#9CA3AF" />
  </TouchableOpacity>
);
