import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { styles, colors } from '../RegisterScreen.styles';
import { useLanguage } from '../../../utils/LanguageContext';

export interface RoomAcDropdownProps {
  value: 'AC' | 'Non AC';
  onChange: (val: 'AC' | 'Non AC') => void;
  isOpen: boolean;
  onToggle: () => void;
  label?: string;
}

export function RoomAcDropdown({
  value,
  onChange,
  isOpen,
  onToggle,
  label,
}: RoomAcDropdownProps) {
  const { t } = useLanguage();
  const displayLabel = label ?? t('room_ac_type');
  return (
    <View style={{ marginBottom: 6 }}>
      {displayLabel ? <Text style={[styles.sharingInputLabel, { marginTop: 14 }]}>{displayLabel}</Text> : null}
      <Pressable
        onPress={onToggle}
        style={{
          height: 48,
          backgroundColor: colors.cardBg,
          borderRadius: 12,
          borderWidth: 1.5,
          borderColor: isOpen ? colors.purplePrimary : colors.borderInput,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: 14,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <MaterialCommunityIcons
            name={value === 'AC' ? 'air-conditioner' : 'fan'}
            size={18}
            color={value === 'AC' ? colors.purplePrimary : colors.textSecondary}
            style={{ marginRight: 8 }}
          />
          <Text style={{ fontSize: 14, fontWeight: '700', color: colors.textPrimary }}>
            {value === 'AC' ? t('ac_label') : t('non_ac')}
          </Text>
        </View>
        <Ionicons
          name={isOpen ? 'chevron-up' : 'chevron-down'}
          size={18}
          color={colors.textSecondary}
        />
      </Pressable>

      {isOpen && (
        <View
          style={{
            marginTop: 6,
            backgroundColor: '#FFFFFF',
            borderRadius: 12,
            borderWidth: 1.5,
            borderColor: colors.borderLight,
            overflow: 'hidden',
          }}
        >
          {(['Non AC', 'AC'] as const).map((opt) => {
            const isSelected = value === opt;
            return (
              <Pressable
                key={opt}
                onPress={() => {
                  onChange(opt);
                  onToggle();
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: 12,
                  paddingHorizontal: 14,
                  backgroundColor: isSelected ? '#F5F3FF' : '#FFFFFF',
                  borderBottomWidth: opt === 'Non AC' ? 1 : 0,
                  borderBottomColor: '#F3F4F6',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <MaterialCommunityIcons
                    name={opt === 'AC' ? 'air-conditioner' : 'fan'}
                    size={18}
                    color={isSelected ? colors.purplePrimary : colors.textSecondary}
                    style={{ marginRight: 8 }}
                  />
                  <Text
                    style={{
                      fontSize: 14,
                      fontWeight: isSelected ? '700' : '500',
                      color: isSelected ? colors.purplePrimary : colors.textPrimary,
                    }}
                  >
                    {opt === 'AC' ? t('ac_label') : t('non_ac')}
                  </Text>
                </View>
                {isSelected && (
                  <Ionicons name="checkmark" size={18} color={colors.purplePrimary} />
                )}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

export default RoomAcDropdown;

