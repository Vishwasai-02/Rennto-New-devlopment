import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  Pressable,
  ScrollView,
  TouchableWithoutFeedback,
  PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { FilterState, DistanceType, FacilityType } from '../types';
import { filterModalStyles as s } from './FilterModal.styles';
import {
  CITIES,
  AREAS,
  getAreasForCity,
  SORT_OPTIONS,
  DISTANCE_OPTIONS,
  CATEGORY_OPTIONS,
  ALL_FACILITIES,
} from './filter.data';
import {
  CloseIcon,
  FilterSlidersIcon,
  ChevronDownIcon,
  TargetIcon,
  SortArrowsIcon,
  ResetArrowIcon,
} from './TenantIcons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { FilterLocationSection } from './FilterLocationSection';
import { FilterPriceSection } from './FilterPriceSection';

interface Props {
  visible: boolean;
  onClose: () => void;
  filters: FilterState;
  onApply: (f: FilterState) => void;
  onReset: () => void;
}

export function FilterModal({ visible, onClose, filters, onApply, onReset }: Props) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<any>(null);
  const [draft, setDraft] = useState<FilterState>(filters);
  const [dropdown, setDropdown] = useState<'state' | 'city' | 'area' | 'sort' | null>(null);
  const [sliderPct, setSliderPct] = useState(1);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [trackWidth, setTrackWidth] = useState(0);
  const trackWidthRef = useRef(0);
  const startXRef = useRef(0);

  useEffect(() => {
    setDraft(filters);
    const clamped = Math.min(1, Math.max(0.02, filters.maxPrice / 100000));
    setSliderPct(clamped);
  }, [filters, visible]);

  const handlePriceSelect = (val: number) => {
    const clamped = Math.max(2000, Math.min(100000, val));
    setSliderPct(clamped / 100000);
    setDraft((prev) => ({ ...prev, maxPrice: clamped }));
  };

  const updateFromPosition = useCallback((x: number) => {
    const width = trackWidthRef.current;
    if (width <= 0) return;
    const rawPct = Math.max(0.02, Math.min(1, x / width));
    const rawPrice = rawPct * 100000;
    let steppedPrice: number;
    if (rawPrice <= 10000) {
      steppedPrice = Math.round(rawPrice / 500) * 500;
    } else if (rawPrice <= 30000) {
      steppedPrice = Math.round(rawPrice / 1000) * 1000;
    } else {
      steppedPrice = Math.round(rawPrice / 2500) * 2500;
    }
    steppedPrice = Math.max(2000, Math.min(100000, steppedPrice));
    setSliderPct(steppedPrice / 100000);
    setDraft((prev) => ({ ...prev, maxPrice: steppedPrice }));
  }, []);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onStartShouldSetPanResponderCapture: () => true,
        onMoveShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponderCapture: () => true,
        onPanResponderGrant: (evt) => {
          setScrollEnabled(false);
          startXRef.current = evt.nativeEvent.locationX;
          updateFromPosition(evt.nativeEvent.locationX);
        },
        onPanResponderMove: (evt, gestureState) => {
          const currentX = startXRef.current + gestureState.dx;
          updateFromPosition(currentX);
        },
        onPanResponderRelease: () => setScrollEnabled(true),
        onPanResponderTerminate: () => setScrollEnabled(true),
        onPanResponderTerminationRequest: () => false,
      }),
    [updateFromPosition]
  );

  const toggleFacility = (item: FacilityType) => {
    setDraft((prev) => ({
      ...prev,
      facilities: prev.facilities.includes(item)
        ? prev.facilities.filter((f) => f !== item)
        : [...prev.facilities, item],
    }));
  };

  const handleApply = () => {
    onApply(draft);
    onClose();
  };

  const handleReset = () => {
    onReset();
    setDraft({
      state: '',
      city: '',
      area: '',
      distance: null,
      category: 'All',
      facilities: [],
      maxPrice: 100000,
      sortBy: 'Recommended',
    });
    setDropdown(null);
    setSliderPct(1);
    onClose();
  };

  const currentCities = draft.state ? CITIES[draft.state] || [] : [];
  const currentAreas = draft.city ? getAreasForCity(draft.city) : [];

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={s.modalOverlay}>
        <TouchableWithoutFeedback onPress={onClose}>
          <View style={s.backdropTouchable} />
        </TouchableWithoutFeedback>

        <View style={s.sheetContainer}>
          <View style={s.dragHandleContainer}>
            <View style={s.dragHandle} />
          </View>

          {/* Header */}
          <View style={s.header}>
            <View style={s.headerLeft}>
              <View style={s.filterIconBadge}>
                <FilterSlidersIcon size={20} color="#6366F1" />
              </View>
              <View style={s.headerTitles}>
                <Text style={s.headerTitle}>{t('filter') || 'Filters'}</Text>
                <Text style={s.headerSubtitle}>{t('filter_subtitle') || 'Find Your Perfect Space'}</Text>
              </View>
            </View>
            <Pressable onPress={onClose} style={s.closeButton} hitSlop={8}>
              <CloseIcon size={16} color="#4B5563" />
            </Pressable>
          </View>

          <ScrollView
            ref={scrollViewRef}
            style={s.scrollView}
            scrollEnabled={scrollEnabled}
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              s.scrollContent,
              { paddingBottom: dropdown === 'sort' ? 220 : 60 },
            ]}
            nestedScrollEnabled={true}
            keyboardShouldPersistTaps="handled"
          >
            {/* State, City, Area Selectors */}
            <FilterLocationSection
              t={t}
              draft={draft}
              setDraft={setDraft}
              dropdown={dropdown}
              setDropdown={setDropdown}
              currentCities={currentCities}
              currentAreas={currentAreas}
            />

            {/* Near By Distance */}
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
                        setDraft({ ...draft, distance: active ? null : dist })
                      }
                    >
                      <View style={s.distanceHeader}>
                        <TargetIcon size={16} color={active ? '#6366F1' : '#6B7280'} />
                        <Text style={[s.distanceTitle, active && s.distanceTitleActive]}>
                          {dist}
                        </Text>
                      </View>
                      <Text style={[s.distanceSubtitle, active && s.distanceSubtitleActive]}>
                        Within {dist}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Category */}
            <View style={s.section}>
              <Text style={s.sectionLabel}>{t('categories') || 'Category'}</Text>
              <View style={s.categoriesRow}>
                {CATEGORY_OPTIONS.map((item) => {
                  const active = draft.category === item.type;
                  return (
                    <Pressable
                      key={item.type}
                      style={[s.categoryCard, active && s.categoryCardActive]}
                      onPress={() => setDraft({ ...draft, category: item.type })}
                    >
                      {item.renderIcon(active ? '#6366F1' : '#6B7280')}
                      <Text style={[s.categoryCardText, active && s.categoryCardTextActive]}>
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Facilities */}
            <View style={s.section}>
              <View style={s.sectionHeaderRow}>
                <Text style={s.sectionLabel}>{t('facilities') || 'Facilities'}</Text>
                <Pressable onPress={() => {}}>
                  <Text style={s.seeAllText}>See All &gt;</Text>
                </Pressable>
              </View>
              <View style={s.chipsWrap}>
                {ALL_FACILITIES.map((fac) => {
                  const active = draft.facilities.includes(fac.name);
                  return (
                    <Pressable
                      key={fac.name}
                      style={[s.facilityChip, active && s.facilityChipActive]}
                      onPress={() => toggleFacility(fac.name)}
                    >
                      {fac.renderIcon(active ? '#6366F1' : '#4B5563')}
                      <Text style={[s.facilityChipText, active && s.facilityChipTextActive]}>
                        {fac.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            {/* Price Range Slider */}
            <FilterPriceSection
              t={t}
              draft={draft}
              sliderPct={sliderPct}
              trackWidth={trackWidth}
              setTrackWidth={setTrackWidth}
              trackWidthRef={trackWidthRef}
              panHandlers={panResponder.panHandlers}
              handlePriceSelect={handlePriceSelect}
            />

            {/* Sort By */}
            <View style={s.section}>
              <Text style={s.sectionLabel}>{t('sort_by') || 'Sort By'}</Text>
              <Pressable
                style={s.selectBox}
                onPress={() => {
                  const next = dropdown === 'sort' ? null : 'sort';
                  setDropdown(next);
                  if (next === 'sort') {
                    setTimeout(() => {
                      scrollViewRef.current?.scrollToEnd({ animated: true });
                    }, 100);
                  }
                }}
              >
                <View style={s.selectBoxLeft}>
                  <SortArrowsIcon size={16} color="#6366F1" />
                  <Text style={s.selectBoxText}>{draft.sortBy}</Text>
                </View>
                <ChevronDownIcon size={14} color="#6B7280" />
              </Pressable>
              {dropdown === 'sort' && (
                <View style={s.optionsModal}>
                  <ScrollView
                    nestedScrollEnabled={true}
                    style={s.dropdownScroll}
                    showsVerticalScrollIndicator={true}
                  >
                    {SORT_OPTIONS.map((opt) => (
                      <Pressable
                        key={opt}
                        style={s.optionItem}
                        onPress={() => {
                          setDraft({ ...draft, sortBy: opt });
                          setDropdown(null);
                        }}
                      >
                        <Text style={[s.optionText, draft.sortBy === opt && s.optionTextSelected]}>
                          {opt}
                        </Text>
                      </Pressable>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>
          </ScrollView>

          {/* Sticky Bottom Actions */}
          <View style={[s.footerBar, { paddingBottom: Math.max(22, insets.bottom + 10) }]}>
            <Pressable style={s.resetButton} onPress={handleReset}>
              <ResetArrowIcon size={16} color="#6366F1" />
              <Text style={s.resetButtonText}>{t('reset_all') || 'Reset All'}</Text>
            </Pressable>
            <Pressable style={s.applyButton} onPress={handleApply}>
              <FilterSlidersIcon size={18} color="#FFFFFF" />
              <Text style={s.applyButtonText}>{t('apply_filters') || 'Apply Filters'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}
