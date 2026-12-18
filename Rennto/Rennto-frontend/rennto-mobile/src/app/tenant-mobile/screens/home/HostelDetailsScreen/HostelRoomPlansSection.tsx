import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from './HostelRoomPlansSection.styles';
import {
  getRoomPlansForBasePrice,
  filterRoomPlansByAc,
  SharingType,
  RoomPlan,
} from './hostel.data';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizePlanBadge,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';

export interface HostelRoomPlansSectionProps {
  selectedSharing: SharingType;
  isAcSelected: boolean;
  onSelectSharing: (sharing: SharingType) => void;
  onToggleAc: (isAc: boolean) => void;
  baseRent?: number;
  acExtraCharge?: number;
  plans?: RoomPlan[];
  hasAcSupport?: boolean;
  hasNonAcSupport?: boolean;
}

export function HostelRoomPlansSection({
  selectedSharing,
  isAcSelected,
  onSelectSharing,
  onToggleAc,
  baseRent,
  acExtraCharge = 0,
  plans: customPlans,
  hasAcSupport = true,
  hasNonAcSupport = true,
}: HostelRoomPlansSectionProps) {
  const { t } = useLanguage();
  const rawPlans = React.useMemo(() => {
    if (customPlans && customPlans.length > 0) return customPlans;
    return getRoomPlansForBasePrice(baseRent, acExtraCharge, hasAcSupport);
  }, [customPlans, baseRent, acExtraCharge, hasAcSupport]);

  const hasAcOptions = React.useMemo(
    () => hasAcSupport !== false && rawPlans.some((p) => p.hasAc !== false),
    [hasAcSupport, rawPlans]
  );

  const hasNonAcOptions = React.useMemo(
    () => hasNonAcSupport !== false && rawPlans.some((p) => p.hasNonAc !== false),
    [hasNonAcSupport, rawPlans]
  );

  // Filter plans strictly based on whether AC or Non-AC rooms exist for that sharing type
  const plans = React.useMemo(
    () => filterRoomPlansByAc(rawPlans, isAcSelected),
    [rawPlans, isAcSelected]
  );

  // Keep AC/Non-AC toggle aligned with what rooms actually exist
  React.useEffect(() => {
    if (!hasAcOptions && isAcSelected) {
      onToggleAc(false);
    } else if (hasAcOptions && !hasNonAcOptions && !isAcSelected) {
      onToggleAc(true);
    }
  }, [hasAcOptions, hasNonAcOptions, isAcSelected, onToggleAc]);

  // If currently selected sharing is not in filtered plans, select the first available plan
  React.useEffect(() => {
    if (plans.length > 0 && !plans.some((p) => p.id === selectedSharing)) {
      onSelectSharing(plans[0].id);
    }
  }, [plans, selectedSharing, onSelectSharing]);

  const acExtraLabel = React.useMemo(() => {
    if (acExtraCharge && acExtraCharge > 0) {
      return `${t('ac_label')} (+₹${acExtraCharge.toLocaleString('en-IN')})`;
    }
    return t('ac_label');
  }, [acExtraCharge, t]);

  return (
    <View style={s.sectionCard}>
      <View style={s.sectionTitleRow}>
        <View>
          <Text style={s.sectionTitle}>{t('room_sharing_pricing')}</Text>
          <Text style={s.sectionSubtitle}>{t('select_sharing_view_tariff')}</Text>
        </View>
      </View>

      {/* Room Air Conditioning Toggle (Show toggle only when both AC & Non-AC exist) */}
      {hasAcOptions && hasNonAcOptions ? (
        <View style={s.acToggleRow}>
          <Text style={s.acToggleText}>{t('room_air_conditioning')}</Text>
          <View style={s.acToggleButtons}>
            <TouchableOpacity
              style={[s.acToggleButton, !isAcSelected && s.acToggleButtonActive]}
              onPress={() => onToggleAc(false)}
            >
              <Text
                style={[s.acToggleBtnText, !isAcSelected && s.acToggleBtnTextActive]}
                numberOfLines={1}
              >
                {t('non_ac')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[s.acToggleButton, isAcSelected && s.acToggleButtonActive]}
              onPress={() => onToggleAc(true)}
            >
              <Text
                style={[s.acToggleBtnText, isAcSelected && s.acToggleBtnTextActive]}
                numberOfLines={1}
              >
                {acExtraLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : hasAcOptions ? (
        <View style={[s.acToggleRow, { justifyContent: 'space-between', paddingVertical: 4 }]}>
          <Text style={s.acToggleText}>{t('room_air_conditioning')}</Text>
          <View style={{ backgroundColor: '#F5F3FF', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#7C3AED' }}>{t('ac_property_badge')}</Text>
          </View>
        </View>
      ) : (
        <View style={[s.acToggleRow, { justifyContent: 'space-between', paddingVertical: 4 }]}>
          <Text style={s.acToggleText}>{t('room_air_conditioning')}</Text>
          <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 6 }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#64748B' }}>{t('non_ac_property_badge')}</Text>
          </View>
        </View>
      )}

      {/* Sharing Room and Pricing Cards Only */}
      <View style={s.sharingCardsWrap}>
        {plans.length === 0 ? (
          <View style={[s.sharingCard, { paddingVertical: 16, alignItems: 'center' }]}>
            <Text style={{ fontSize: 13, fontWeight: '600', color: '#64748B' }}>
              {t('no_sharing_rooms_available', { acType: isAcSelected ? t('ac_label') : t('non_ac') })}
            </Text>
          </View>
        ) : (
          plans.map((plan) => {
            const isSelected = selectedSharing === plan.id;
            const price = isAcSelected ? plan.acPrice : plan.basePrice;
            return (
              <TouchableOpacity
                key={plan.id}
                style={[
                  s.sharingCard,
                  isSelected && s.sharingCardActive,
                  { paddingVertical: 14, paddingHorizontal: 16 },
                ]}
                activeOpacity={0.85}
                onPress={() => onSelectSharing(plan.id)}
              >
                <View style={[s.sharingCardHeader, { marginBottom: 0 }]}>
                  <View style={s.sharingTitleWrap}>
                    <Ionicons
                      name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                      size={20}
                      color={isSelected ? '#7C3AED' : '#9CA3AF'}
                    />
                    <View style={s.titleWithBadge}>
                      <Text style={s.sharingTitle} numberOfLines={1}>
                        {localizeSharingText(plan.title, t)}
                      </Text>
                      {plan.badge ? (
                        <View style={s.popularPill}>
                          <Text style={s.popularPillText}>{localizePlanBadge(plan.badge, t)}</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>

                  <View style={s.priceCol}>
                    <Text style={s.sharingPrice}>
                      ₹{price.toLocaleString('en-IN')}{' '}
                      <Text style={s.sharingPerMonth}>{t('per_mo')}</Text>
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </View>
    </View>
  );
}

export default HostelRoomPlansSection;
