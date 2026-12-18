import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { hostelFilterModalStyles as s } from '../HostelFilterModal.styles';
import { DISTANCE_OPTIONS } from '../../TenantHomeScreen/filter.data';
import { TargetIcon, BedIcon } from '../../TenantHomeScreen/TenantIcons';
import { HostelFilterState, SharingOption } from '../types';

export const SHARING_CONFIGS: { type: SharingOption; label: string; sub: string }[] = [
  { type: '1 Sharing', label: '1 Sharing', sub: 'Single / Private Room' },
  { type: '2 Sharing', label: '2 Sharing', sub: 'Double Sharing Bed' },
  { type: '3 Sharing', label: '3 Sharing', sub: 'Triple Sharing Bed' },
  { type: '4 Sharing', label: '4 Sharing', sub: 'Four Sharing Bed' },
];

interface HostelFilterSharingSectionProps {
  t: (k: string) => string;
  draft: HostelFilterState;
  setDraft: React.Dispatch<React.SetStateAction<HostelFilterState>>;
  handleSelectSharing: (item: SharingOption) => void;
}

export const HostelFilterSharingSection: React.FC<HostelFilterSharingSectionProps> = ({
  t,
  draft,
  setDraft,
  handleSelectSharing,
}) => {
  return (
    <>
      {/* 4. Near By Distance */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>{t('near_by') || 'Near By (Distance)'}</Text>
        <View style={s.grid2x2}>
          {DISTANCE_OPTIONS.map((dist) => {
            const active = draft.distance === dist;
            return (
              <Pressable
                key={dist}
                style={[s.distanceCard, active && s.distanceCardActive]}
                onPress={() =>
                  setDraft((prev) => ({ ...prev, distance: active ? null : dist }))
                }
              >
                <View style={s.distanceHeader}>
                  <TargetIcon size={16} color={active ? '#8B5CF6' : '#6B7280'} />
                  <Text style={[s.distanceText, active && s.distanceTextActive]}>
                    {dist}
                  </Text>
                </View>
                <Text style={[s.distanceSub, active && s.distanceSubActive]}>
                  {t('radius') || 'Radius'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 5. Sharings (1, 2, 3, 4 Sharings) - Only One Selected */}
      <View style={s.section}>
        <View style={s.sectionHeaderRow}>
          <Text style={s.sectionLabel}>{t('sharings_select_one') || 'Sharings (Select One)'}</Text>
          {draft.sharing && (
            <Pressable onPress={() => setDraft((p) => ({ ...p, sharing: null }))}>
              <Text style={s.clearText}>{t('clear') || 'Clear'}</Text>
            </Pressable>
          )}
        </View>
        <View style={s.sharingGrid}>
          {SHARING_CONFIGS.map((item) => {
            const active = draft.sharing === item.type;
            return (
              <Pressable
                key={item.type}
                style={[s.sharingCard, active && s.sharingCardActive]}
                onPress={() => handleSelectSharing(item.type)}
              >
                <View style={s.sharingHeader}>
                  <BedIcon size={18} color={active ? '#8B5CF6' : '#6B7280'} />
                  {active ? (
                    <Ionicons name="checkmark-circle" size={18} color="#8B5CF6" />
                  ) : (
                    <Ionicons name="ellipse-outline" size={18} color="#D1D5DB" />
                  )}
                </View>
                <Text style={[s.sharingTitle, active && s.sharingTitleActive]}>
                  {item.label}
                </Text>
                <Text style={[s.sharingSub, active && s.sharingSubActive]}>
                  {item.sub}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </>
  );
};

