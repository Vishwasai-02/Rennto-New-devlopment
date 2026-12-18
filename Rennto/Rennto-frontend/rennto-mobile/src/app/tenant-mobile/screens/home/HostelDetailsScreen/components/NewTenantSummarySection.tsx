import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { styles as s } from '../HostelBookNowModals.styles';
import { RoomPlan, SharingType } from '../hostel.data';
import { formatDateToDDMMYYYY } from './bookingDateUtils';
import { useLanguage } from '../../../../../../utils/LanguageContext';
import { localizeSharingText } from '../../../../../../utils/translations/domainLabels';

export interface NewTenantSummarySectionProps {
  propertyTitle: string;
  checkInDate: string;
  effectiveAcSupport: boolean;
  effectiveNonAcSupport: boolean;
  acMode: boolean;
  acExtraCharge: number;
  plans: RoomPlan[];
  sharingPreference: SharingType;
  dynamicMonthlyRent: number;
  onSelectAcMode: (ac: boolean) => void;
  onSelectSharing: (sharing: SharingType) => void;
}

export function NewTenantSummarySection({
  propertyTitle,
  checkInDate,
  effectiveAcSupport,
  effectiveNonAcSupport,
  acMode,
  acExtraCharge,
  plans,
  sharingPreference,
  dynamicMonthlyRent,
  onSelectAcMode,
  onSelectSharing,
}: NewTenantSummarySectionProps) {
  const { t } = useLanguage();

  return (
    <>
      {/* Room Air Conditioning (AC / Non-AC) */}
      <View style={s.fieldSection}>
        <Text style={s.fieldLabel}>{t('room_ac_req_label')}</Text>
        {effectiveAcSupport && effectiveNonAcSupport ? (
          <View style={s.chipsRow}>
            <TouchableOpacity
              style={[s.chip, !acMode && s.activeChip]}
              onPress={() => onSelectAcMode(false)}
            >
              <Text style={[s.chipText, !acMode && s.activeChipText]}>
                ❄️ {t('non_ac_label')}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[s.chip, acMode && s.activeChip]}
              onPress={() => onSelectAcMode(true)}
            >
              <Text style={[s.chipText, acMode && s.activeChipText]}>
                {acExtraCharge > 0
                  ? `⚡ ${t('ac_label')} (+₹${acExtraCharge.toLocaleString('en-IN')})`
                  : `⚡ ${t('ac_label')}`}
              </Text>
            </TouchableOpacity>
          </View>
        ) : effectiveAcSupport ? (
          <View style={{ backgroundColor: '#F5F3FF', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, alignSelf: 'flex-start' }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#7C3AED' }}>
              ⚡ {t('ac_only_all_rooms_ac')}
            </Text>
          </View>
        ) : (
          <View style={{ backgroundColor: '#F1F5F9', paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, alignSelf: 'flex-start' }}>
            <Text style={{ fontSize: 12, fontWeight: '700', color: '#475569' }}>
              ❄️ {t('non_ac_only_no_ac')}
            </Text>
          </View>
        )}
      </View>

      {/* Sharing Preference - Coming directly from backend property plans */}
      <View style={s.fieldSection}>
        <Text style={s.fieldLabel}>{t('sharing_pref_property_layout')}</Text>
        <View style={s.chipsRow}>
          {plans.map((plan) => {
            const isActive = sharingPreference === plan.id;
            const planPrice = acMode ? plan.acPrice : plan.basePrice;
            return (
              <TouchableOpacity
                key={plan.id}
                style={[s.chip, isActive && s.activeChip]}
                onPress={() => onSelectSharing(plan.id)}
              >
                <Text style={[s.chipText, isActive && s.activeChipText]}>
                  {localizeSharingText(plan.id, t)} (₹{planPrice.toLocaleString('en-IN')})
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Booking Summary */}
      <View style={s.summaryCard}>
        <View style={s.summaryRow}>
          <Text style={s.summaryLabel}>{t('property_label')}</Text>
          <Text style={s.summaryValue}>{propertyTitle}</Text>
        </View>
        <View style={s.summaryRow}>
          <Text style={s.summaryLabel}>{t('room_type_label')}</Text>
          <Text style={s.summaryValue}>
            {localizeSharingText(sharingPreference, t)} ({acMode ? t('ac_label') : t('non_ac_label')})
          </Text>
        </View>
        <View style={s.summaryRow}>
          <Text style={s.summaryLabel}>{t('check_in')}</Text>
          <Text style={s.summaryValue}>
            {checkInDate ? formatDateToDDMMYYYY(checkInDate) : t('not_selected')}
          </Text>
        </View>
        <View style={s.totalPriceRow}>
          <Text style={s.totalPriceLabel}>{t('monthly_rent_label')}</Text>
          <Text style={s.totalPriceValue}>
            ₹{dynamicMonthlyRent.toLocaleString('en-IN')}{t('per_mo')}
          </Text>
        </View>
      </View>
    </>
  );
}
