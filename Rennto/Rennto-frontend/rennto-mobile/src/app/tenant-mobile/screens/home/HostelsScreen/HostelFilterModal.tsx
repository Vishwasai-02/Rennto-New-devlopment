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
import { Ionicons } from '@expo/vector-icons';
import { HostelFilterState, SharingOption } from './types';
import { hostelFilterModalStyles as s } from './HostelFilterModal.styles';
import {
  CITIES,
  AREAS,
  getAreasForCity,
  SORT_OPTIONS,
  ALL_FACILITIES,
} from '../TenantHomeScreen/filter.data';
import {
  CloseIcon,
  FilterSlidersIcon,
  ChevronDownIcon,
  SortArrowsIcon,
  ResetArrowIcon,
} from '../TenantHomeScreen/TenantIcons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { HostelFilterLocationSection } from './components/HostelFilterLocationSection';
import { HostelFilterSharingSection } from './components/HostelFilterSharingSection';
import { HostelFilterFacilitiesSection } from './components/HostelFilterFacilitiesSection';
import { HostelFilterPriceSection } from './components/HostelFilterPriceSection';

interface Props {
  visible: boolean;
  onClose: () => void;
  filters: HostelFilterState;
  onApply: (f: HostelFilterState) => void;
  onReset: () => void;
}

export function HostelFilterModal({ visible, onClose, filters, onApply, onReset }: Props) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const scrollViewRef = useRef<any>(null);
  const [draft, setDraft] = useState<HostelFilterState>(filters);
  const [dropdown, setDropdown] = useState<'state' | 'city' | 'area' | 'sort' | null>(null);
  const [sliderPct, setSliderPct] = useState(1);
  const [scrollEnabled, setScrollEnabled] = useState(true);
  const [trackWidth, setTrackWidth] = useState(0);
  const trackWidthRef = useRef(0);
  const startXRef = useRef(0);

  // Custom facility input state
  const [newFacilityText, setNewFacilityText] = useState('');
  const [customFacilities, setCustomFacilities] = useState<string[]>([]);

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

  const handleSelectSharing = (item: SharingOption) => {
    setDraft((prev) => ({
      ...prev,
      sharing: prev.sharing === item ? null : item,
    }));
  };

  const toggleFacility = (item: string) => {
    setDraft((prev) => {
      const exists = prev.facilities.some((f) => f.toLowerCase() === item.toLowerCase());
      return {
        ...prev,
        facilities: exists
          ? prev.facilities.filter((f) => f.toLowerCase() !== item.toLowerCase())
          : [...prev.facilities, item],
      };
    });
  };

  const handleAddFacility = () => {
    const trimmed = newFacilityText.trim();
    if (!trimmed) return;
    const formatted = trimmed.charAt(0).toUpperCase() + trimmed.slice(1);
    const existsBuiltin = ALL_FACILITIES.some((f) => f.name.toLowerCase() === trimmed.toLowerCase());
    const existsCustom = customFacilities.some((f) => f.toLowerCase() === trimmed.toLowerCase());
    if (!existsBuiltin && !existsCustom) {
      setCustomFacilities((prev) => [...prev, formatted]);
    }
    if (!draft.facilities.some((f) => f.toLowerCase() === trimmed.toLowerCase())) {
      setDraft((prev) => ({ ...prev, facilities: [...prev.facilities, formatted] }));
    }
    setNewFacilityText('');
  };

  const handleRemoveCustomFacility = (facName: string) => {
    setCustomFacilities((prev) => prev.filter((f) => f !== facName));
    setDraft((prev) => ({
      ...prev,
      facilities: prev.facilities.filter((f) => f.toLowerCase() !== facName.toLowerCase()),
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
      sharing: null,
      facilities: [],
      maxPrice: 100000,
      sortBy: 'Recommended',
    });
    setSliderPct(1);
    setNewFacilityText('');
    setDropdown(null);
    onClose();
  };

  const allCities = useMemo(() => {
    const list: string[] = [];
    Object.values(CITIES).forEach((cities) => {
      cities.forEach((c) => {
        if (!list.includes(c)) list.push(c);
      });
    });
    return list;
  }, []);

  const currentCities = useMemo(() => {
    if (draft.state && CITIES[draft.state]) {
      return CITIES[draft.state];
    }
    return allCities;
  }, [draft.state, allCities]);

  const currentAreas = useMemo(() => {
    if (draft.city) {
      return getAreasForCity(draft.city);
    }
    if (draft.state && CITIES[draft.state]) {
      const areas: string[] = [];
      CITIES[draft.state].forEach((c) => {
        getAreasForCity(c).forEach((a) => {
          if (!areas.includes(a)) areas.push(a);
        });
      });
      return areas;
    }
    const allAreas: string[] = [];
    Object.keys(CITIES).forEach((st) => {
      CITIES[st].forEach((c) => {
        getAreasForCity(c).forEach((a) => {
          if (!allAreas.includes(a)) allAreas.push(a);
        });
      });
    });
    return allAreas;
  }, [draft.state, draft.city]);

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
                <Ionicons name="options-outline" size={22} color="#8B5CF6" />
              </View>
              <View style={s.headerTitles}>
                <Text style={s.headerTitle}>{t('hostel_filters') || 'Hostel Filters'}</Text>
                <Text style={s.headerSubtitle}>{t('filter_subtitle') || 'Find Your Perfect Room & Bed'}</Text>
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
            {/* 1, 2, 3: State, City, Area */}
            <HostelFilterLocationSection
              t={t}
              draft={draft}
              setDraft={setDraft}
              dropdown={dropdown}
              setDropdown={setDropdown}
              currentCities={currentCities}
              currentAreas={currentAreas}
            />

            {/* 4, 5: Near By Distance & Sharings */}
            <HostelFilterSharingSection
              t={t}
              draft={draft}
              setDraft={setDraft}
              handleSelectSharing={handleSelectSharing}
            />

            {/* 6: Facilities with Custom Addition */}
            <HostelFilterFacilitiesSection
              t={t}
              draft={draft}
              setDraft={setDraft}
              newFacilityText={newFacilityText}
              setNewFacilityText={setNewFacilityText}
              customFacilities={customFacilities}
              handleAddFacility={handleAddFacility}
              handleRemoveCustomFacility={handleRemoveCustomFacility}
              toggleFacility={toggleFacility}
            />

            {/* 7: Price Range Draggable Slider */}
            <HostelFilterPriceSection
              t={t}
              draft={draft}
              sliderPct={sliderPct}
              trackWidth={trackWidth}
              setTrackWidth={setTrackWidth}
              trackWidthRef={trackWidthRef}
              panHandlers={panResponder.panHandlers}
              handlePriceSelect={handlePriceSelect}
            />

            {/* 8. Sort By */}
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
                  <SortArrowsIcon size={16} color="#8B5CF6" />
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
                          setDraft((prev) => ({ ...prev, sortBy: opt }));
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
              <ResetArrowIcon size={16} color="#8B5CF6" />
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

export default HostelFilterModal;
