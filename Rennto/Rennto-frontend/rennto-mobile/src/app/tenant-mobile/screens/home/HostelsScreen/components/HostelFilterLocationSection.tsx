import React from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { hostelFilterModalStyles as s } from '../HostelFilterModal.styles';
import { STATES, CITIES, getAreasForCity } from '../../TenantHomeScreen/filter.data';
import { LocationPinIcon, ChevronDownIcon } from '../../TenantHomeScreen/TenantIcons';
import { HostelFilterState } from '../types';

interface HostelFilterLocationSectionProps {
  t: (k: string) => string;
  draft: HostelFilterState;
  setDraft: React.Dispatch<React.SetStateAction<HostelFilterState>>;
  dropdown: 'state' | 'city' | 'area' | 'sort' | null;
  setDropdown: (v: 'state' | 'city' | 'area' | 'sort' | null) => void;
  currentCities: string[];
  currentAreas: string[];
}

const findStateForCity = (cityName: string): string => {
  for (const [st, cities] of Object.entries(CITIES)) {
    if (cities.includes(cityName)) return st;
  }
  return '';
};

const findCityForArea = (areaName: string): { state: string; city: string } => {
  for (const [st, cities] of Object.entries(CITIES)) {
    for (const ct of cities) {
      const areas = getAreasForCity(ct);
      if (areas.includes(areaName)) {
        return { state: st, city: ct };
      }
    }
  }
  return { state: '', city: '' };
};

export const HostelFilterLocationSection: React.FC<HostelFilterLocationSectionProps> = ({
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
      {/* 1. State */}
      <View style={s.section}>
        <View style={s.sectionHeaderRow}>
          <Text style={[s.sectionLabel, { marginBottom: 0 }]}>{t('state') || 'State'}</Text>
          {Boolean(draft.state) && (
            <Pressable
              onPress={() => {
                setDraft((prev) => ({ ...prev, state: '', city: '', area: '' }));
                setDropdown(null);
              }}
              hitSlop={8}
            >
              <Text style={s.clearText}>{t('clear') || 'Clear'}</Text>
            </Pressable>
          )}
        </View>
        <Pressable
          style={s.selectBox}
          onPress={() => setDropdown(dropdown === 'state' ? null : 'state')}
        >
          <View style={s.selectBoxLeft}>
            <LocationPinIcon size={16} color="#8B5CF6" />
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
              {STATES.map((st) => {
                const isSelected = draft.state === st;
                return (
                  <Pressable
                    key={st}
                    style={[s.optionItem, isSelected && s.optionItemSelected]}
                    onPress={() => {
                      setDraft((prev) => ({
                        ...prev,
                        state: isSelected ? '' : st,
                        city: '',
                        area: '',
                      }));
                      setDropdown(null);
                    }}
                  >
                    <Text style={[s.optionText, isSelected && s.optionTextSelected]}>
                      {st}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        )}
      </View>

      {/* 2. City */}
      <View style={s.section}>
        <View style={s.sectionHeaderRow}>
          <Text style={[s.sectionLabel, { marginBottom: 0 }]}>{t('city') || 'City'}</Text>
          {Boolean(draft.city) && (
            <Pressable
              onPress={() => {
                setDraft((prev) => ({ ...prev, city: '', area: '' }));
                setDropdown(null);
              }}
              hitSlop={8}
            >
              <Text style={s.clearText}>{t('clear') || 'Clear'}</Text>
            </Pressable>
          )}
        </View>
        <Pressable
          style={s.selectBox}
          onPress={() => setDropdown(dropdown === 'city' ? null : 'city')}
        >
          <View style={s.selectBoxLeft}>
            <LocationPinIcon size={16} color={draft.city ? '#8B5CF6' : '#6B7280'} />
            <Text style={draft.city ? s.selectBoxText : s.selectBoxPlaceholder}>
              {draft.city || (t('select_city') || 'Select City')}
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
                currentCities.map((ct) => {
                  const isSelected = draft.city === ct;
                  return (
                    <Pressable
                      key={ct}
                      style={[s.optionItem, isSelected && s.optionItemSelected]}
                      onPress={() => {
                        if (isSelected) {
                          setDraft((prev) => ({ ...prev, city: '', area: '' }));
                        } else {
                          const ownerState = draft.state || findStateForCity(ct);
                          setDraft((prev) => ({
                            ...prev,
                            state: ownerState,
                            city: ct,
                            area: '',
                          }));
                        }
                        setDropdown(null);
                      }}
                    >
                      <Text style={[s.optionText, isSelected && s.optionTextSelected]}>
                        {ct}
                      </Text>
                    </Pressable>
                  );
                })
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

      {/* 3. Area */}
      <View style={s.section}>
        <View style={s.sectionHeaderRow}>
          <Text style={[s.sectionLabel, { marginBottom: 0 }]}>{t('area') || 'Area'}</Text>
          {Boolean(draft.area) && (
            <Pressable
              onPress={() => {
                setDraft((prev) => ({ ...prev, area: '' }));
                setDropdown(null);
              }}
              hitSlop={8}
            >
              <Text style={s.clearText}>{t('clear') || 'Clear'}</Text>
            </Pressable>
          )}
        </View>
        <Pressable
          style={s.selectBox}
          onPress={() => setDropdown(dropdown === 'area' ? null : 'area')}
        >
          <View style={s.selectBoxLeft}>
            <LocationPinIcon size={16} color={draft.area ? '#8B5CF6' : '#6B7280'} />
            <Text style={draft.area ? s.selectBoxText : s.selectBoxPlaceholder}>
              {draft.area || (t('select_area') || 'Select Area')}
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
                currentAreas.map((ar) => {
                  const isSelected = draft.area === ar;
                  return (
                    <Pressable
                      key={ar}
                      style={[s.optionItem, isSelected && s.optionItemSelected]}
                      onPress={() => {
                        if (isSelected) {
                          setDraft((prev) => ({ ...prev, area: '' }));
                        } else {
                          const found = findCityForArea(ar);
                          setDraft((prev) => ({
                            ...prev,
                            state: prev.state || found.state,
                            city: prev.city || found.city,
                            area: ar,
                          }));
                        }
                        setDropdown(null);
                      }}
                    >
                      <Text style={[s.optionText, isSelected && s.optionTextSelected]}>
                        {ar}
                      </Text>
                    </Pressable>
                  );
                })
              ) : (
                <View style={s.optionItem}>
                  <Text style={[s.optionText, { color: '#9CA3AF' }]}>
                    {draft.city ? `No areas available for ${draft.city}` : 'No areas available'}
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
