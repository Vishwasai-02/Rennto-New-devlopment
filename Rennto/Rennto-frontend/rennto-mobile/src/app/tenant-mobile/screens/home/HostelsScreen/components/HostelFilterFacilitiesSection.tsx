import React from 'react';
import { View, Text, Pressable, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { hostelFilterModalStyles as s } from '../HostelFilterModal.styles';
import { ALL_FACILITIES } from '../../TenantHomeScreen/filter.data';
import { HostelFilterState } from '../types';

interface HostelFilterFacilitiesSectionProps {
  t: (k: string) => string;
  draft: HostelFilterState;
  setDraft: React.Dispatch<React.SetStateAction<HostelFilterState>>;
  newFacilityText: string;
  setNewFacilityText: (v: string) => void;
  customFacilities: string[];
  handleAddFacility: () => void;
  handleRemoveCustomFacility: (facName: string) => void;
  toggleFacility: (item: string) => void;
}

export const HostelFilterFacilitiesSection: React.FC<HostelFilterFacilitiesSectionProps> = ({
  t,
  draft,
  setDraft,
  newFacilityText,
  setNewFacilityText,
  customFacilities,
  handleAddFacility,
  handleRemoveCustomFacility,
  toggleFacility,
}) => {
  return (
    <View style={s.section}>
      <View style={s.sectionHeaderRow}>
        <Text style={s.sectionLabel}>{t('facilities') || 'Facilities'}</Text>
        {draft.facilities.length > 0 && (
          <Pressable onPress={() => setDraft((p) => ({ ...p, facilities: [] }))}>
            <Text style={s.clearText}>{t('clear') || 'Clear'} ({draft.facilities.length})</Text>
          </Pressable>
        )}
      </View>

      {/* Add Facility Input */}
      <View style={s.addFacilityRow}>
        <View style={s.addFacilityInputWrapper}>
          <Ionicons name="sparkles-outline" size={16} color="#8B5CF6" style={{ marginLeft: 4, marginRight: 6 }} />
          <TextInput
            style={s.addFacilityInput}
            placeholder={t('add_facility_placeholder') || 'Add facility (e.g. Geyser, TV, Mess)'}
            placeholderTextColor="#9CA3AF"
            value={newFacilityText}
            onChangeText={setNewFacilityText}
            onSubmitEditing={handleAddFacility}
            returnKeyType="done"
          />
        </View>
        <Pressable
          style={[
            s.addFacilityButton,
            !newFacilityText.trim() && s.addFacilityButtonDisabled,
          ]}
          onPress={handleAddFacility}
          disabled={!newFacilityText.trim()}
        >
          <Ionicons name="add" size={18} color="#FFFFFF" />
          <Text style={s.addFacilityButtonText}>{t('add_facility') || 'Add'}</Text>
        </Pressable>
      </View>

      {/* Facility Chips */}
      <View style={s.chipsWrap}>
        {ALL_FACILITIES.map((fac) => {
          const active = draft.facilities.some(
            (f) => f.toLowerCase() === fac.name.toLowerCase()
          );
          return (
            <Pressable
              key={fac.name}
              style={[s.facilityChip, active && s.facilityChipActive]}
              onPress={() => toggleFacility(fac.name)}
            >
              {fac.renderIcon(active ? '#8B5CF6' : '#4B5563')}
              <Text style={[s.facilityChipText, active && s.facilityChipTextActive]}>
                {fac.name}
              </Text>
            </Pressable>
          );
        })}

        {/* Custom User-Added Facility Chips */}
        {customFacilities.map((customName) => {
          const active = draft.facilities.some(
            (f) => f.toLowerCase() === customName.toLowerCase()
          );
          return (
            <Pressable
              key={customName}
              style={[s.facilityChip, s.customFacilityChip, active && s.facilityChipActive]}
              onPress={() => toggleFacility(customName)}
            >
              <Ionicons
                name={active ? 'checkmark-circle' : 'checkmark-circle-outline'}
                size={16}
                color={active ? '#8B5CF6' : '#6B7280'}
              />
              <Text style={[s.facilityChipText, active && s.facilityChipTextActive]}>
                {customName}
              </Text>
              <Pressable
                hitSlop={8}
                onPress={(e) => {
                  e.stopPropagation();
                  handleRemoveCustomFacility(customName);
                }}
                style={s.removeCustomBtn}
              >
                <Ionicons name="close-circle" size={16} color={active ? '#8B5CF6' : '#9CA3AF'} />
              </Pressable>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
};

