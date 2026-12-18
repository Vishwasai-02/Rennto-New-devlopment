import React from 'react';
import { View, Text, Pressable } from 'react-native';
import { hostelFilterModalStyles as s } from '../HostelFilterModal.styles';
import { HostelFilterState } from '../types';

export const HOSTEL_PRESET_BUDGETS = [
  { label: 'Under ₹5K', value: 5000 },
  { label: 'Under ₹7K', value: 7000 },
  { label: 'Under ₹10K', value: 10000 },
  { label: 'Under ₹15K', value: 15000 },
  { label: 'Any', value: 100000 },
];

interface HostelFilterPriceSectionProps {
  t: (k: string) => string;
  draft: HostelFilterState;
  sliderPct: number;
  trackWidth: number;
  setTrackWidth: (w: number) => void;
  trackWidthRef: React.MutableRefObject<number>;
  panHandlers: any;
  handlePriceSelect: (val: number) => void;
}

export const HostelFilterPriceSection: React.FC<HostelFilterPriceSectionProps> = ({
  t,
  draft,
  sliderPct,
  trackWidth,
  setTrackWidth,
  trackWidthRef,
  panHandlers,
  handlePriceSelect,
}) => {
  return (
    <View style={s.section}>
      <Text style={s.sectionLabel}>{t('price_range') || 'Price Range'}</Text>

      <View style={s.sliderContainer}>
        {/* Draggable & Tappable Touch Container */}
        <View
          style={s.sliderTouchArea}
          onLayout={(e) => {
            const w = e.nativeEvent.layout.width;
            if (w > 0) {
              trackWidthRef.current = w;
              setTrackWidth(w);
            }
          }}
          {...panHandlers}
        >
          <View style={s.sliderTrack} pointerEvents="none">
            <View
              style={[
                s.sliderFill,
                {
                  width:
                    trackWidth > 0
                      ? Math.max(12, Math.min(trackWidth, sliderPct * (trackWidth - 24) + 12))
                      : `${sliderPct * 100}%`,
                },
              ]}
              pointerEvents="none"
            />
            <View
              style={[
                s.sliderThumb,
                {
                  left:
                    trackWidth > 0
                      ? Math.max(0, Math.min(trackWidth - 24, sliderPct * (trackWidth - 24)))
                      : `${sliderPct * 100}%`,
                  marginLeft: trackWidth > 0 ? 0 : -12,
                },
              ]}
              pointerEvents="none"
            />
          </View>
        </View>

        {/* Price Labels */}
        <View style={s.priceLabelsRow}>
          <Text style={s.priceLabelText}>₹ 0</Text>
          <Text style={s.priceLabelText}>
            {draft.maxPrice >= 100000
              ? '₹ 1,00,000+'
              : `₹ ${draft.maxPrice.toLocaleString('en-IN')}`}
          </Text>
        </View>

        {/* Quick Budget Preset Pills */}
        <View style={s.presetPillsRow}>
          {HOSTEL_PRESET_BUDGETS.map((p) => {
            const isSelected =
              (p.value === 100000 && draft.maxPrice >= 100000) ||
              draft.maxPrice === p.value;
            return (
              <Pressable
                key={p.label}
                style={[s.presetPill, isSelected && s.presetPillActive]}
                onPress={() => handlePriceSelect(p.value)}
              >
                <Text style={[s.presetPillText, isSelected && s.presetPillTextActive]}>
                  {p.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
};

