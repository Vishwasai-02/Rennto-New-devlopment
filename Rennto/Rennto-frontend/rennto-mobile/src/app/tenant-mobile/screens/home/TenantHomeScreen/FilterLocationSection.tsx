import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { filterModalStyles as s } from './FilterModal.styles';
import { STATES } from './filter.data';
import { LocationPinIcon, ChevronDownIcon } from './TenantIcons';
import { FilterState } from '../types';

interface FilterLocationSectionProps {
  t: (k: string) => string;
  draft: FilterState;
  setDraft: React.Dispatch<React.SetStateAction<FilterState>>;
  dropdown: 'state' | 'city' | 'area' | 'sort' | null;
  setDropdown: (v: 'state' | 'city' | 'area' | 'sort' | null) => void;
  currentCities: string[];
  currentAreas: string[];
}

export const FilterLocationSection: React.FC<FilterLocationSectionProps> = ({
  t,
  draft,
  setDraft,
  dropdown,
  setDropdown,
  currentCities,
  currentAreas,
}) => {
  return (
    <>
      {/* State */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>{t('state') || 'State'}</Text>
        <Pressable
          style={s.selectBox}
          onPress={() => setDropdown(dropdown === 'state' ? null : 'state')}
        >
          <View style={s.selectBoxLeft}>
            <LocationPinIcon size={16} color="#6366F1" />
            <Text style={draft.state ? s.selectBoxText : s.selectBoxPlaceholder}>
              {draft.state || (t('select_state') || 'Select State')}
            </Text>
          </View>
          <ChevronDownIcon size={14} color="#6B7280" />
        </Pressable>
        {dropdown === 'state' && (
          <View style={s.optionsModal}>
            <ScrollView
              nestedScrollEnabled={true}
              style={s.dropdownScroll}
              showsVerticalScrollIndicator={true}
            >
              {STATES.map((st) => (
                <Pressable
                  key={st}
                  style={s.optionItem}
                  onPress={() => {
                    setDraft((prev) => ({ ...prev, state: st, city: '', area: '' }));
                    setDropdown(null);
                  }}
                >
                  <Text style={[s.optionText, draft.state === st && s.optionTextSelected]}>
                    {st}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        )}
      </View>

      {/* City */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>{t('city') || 'City'}</Text>
        <Pressable
          style={[s.selectBox, !draft.state && s.selectBoxDisabled]}
          onPress={() => draft.state && setDropdown(dropdown === 'city' ? null : 'city')}
        >
          <View style={s.selectBoxLeft}>
            <LocationPinIcon size={16} color={draft.state ? '#6366F1' : '#D1D5DB'} />
            <Text style={draft.city ? s.selectBoxText : s.selectBoxPlaceholder}>
              {draft.city || (draft.state ? (t('select_city') || 'Select City') : 'Select State first')}
            </Text>
          </View>
          <ChevronDownIcon size={14} color="#6B7280" />
        </Pressable>
        {dropdown === 'city' && (
          <View style={s.optionsModal}>
            <ScrollView
              nestedScrollEnabled={true}
              style={s.dropdownScroll}
              showsVerticalScrollIndicator={true}
            >
              {currentCities.length > 0 ? (
                currentCities.map((ct) => (
                  <Pressable
                    key={ct}
                    style={s.optionItem}
                    onPress={() => {
                      setDraft((prev) => ({ ...prev, city: ct, area: '' }));
                      setDropdown(null);
                    }}
                  >
                    <Text style={[s.optionText, draft.city === ct && s.optionTextSelected]}>
                      {ct}
                    </Text>
                  </Pressable>
                ))
              ) : (
                <View style={s.optionItem}>
                  <Text style={[s.optionText, { color: '#9CA3AF' }]}>
                    No cities available
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        )}
      </View>

      {/* Area */}
      <View style={s.section}>
        <Text style={s.sectionLabel}>{t('area') || 'Area'}</Text>
        <Pressable
          style={[s.selectBox, !draft.city && s.selectBoxDisabled]}
          onPress={() => draft.city && setDropdown(dropdown === 'area' ? null : 'area')}
        >
          <View style={s.selectBoxLeft}>
            <LocationPinIcon size={16} color={draft.city ? '#6366F1' : '#D1D5DB'} />
            <Text style={draft.area ? s.selectBoxText : s.selectBoxPlaceholder}>
              {draft.area || (draft.city ? (t('select_area') || 'Select Area') : 'Select City first')}
            </Text>
          </View>
          <ChevronDownIcon size={14} color="#6B7280" />
        </Pressable>
        {dropdown === 'area' && (
          <View style={s.optionsModal}>
            <ScrollView
              nestedScrollEnabled={true}
              style={s.dropdownScroll}
              showsVerticalScrollIndicator={true}
            >
              {currentAreas.length > 0 ? (
                currentAreas.map((ar) => (
                  <Pressable
                    key={ar}
                    style={s.optionItem}
                    onPress={() => {
                      setDraft((prev) => ({ ...prev, area: ar }));
                      setDropdown(null);
                    }}
                  >
                    <Text style={[s.optionText, draft.area === ar && s.optionTextSelected]}>
                      {ar}
                    </Text>
                  </Pressable>
                ))
              ) : (
                <View style={s.optionItem}>
                  <Text style={[s.optionText, { color: '#9CA3AF' }]}>
                    {draft.city ? `No areas available for ${draft.city}` : 'Select a city first'}
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        )}
      </View>
    </>
  );
};
