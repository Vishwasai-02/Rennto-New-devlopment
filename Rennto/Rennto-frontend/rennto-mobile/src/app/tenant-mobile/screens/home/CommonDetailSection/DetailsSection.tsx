import React from 'react';
import { View, Text, TouchableOpacity, Linking, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from './DetailsSection.styles';
import { HostelDetailsSectionProps } from './types';
import { HostelQuickStatsGrid } from '../HostelDetailsScreen/HostelQuickStatsGrid';
import { HostelRoomPlansSection } from '../HostelDetailsScreen/HostelRoomPlansSection';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeOwnerDisplay,
  localizePropertyCategory,
} from '../../../../../utils/translations/domainLabels';

export function HostelDetailsSection({
  title,
  category,
  ownerName = 'Owned by Property Owner',
  statusBadge,
  monthlyPrice,
  startingPrice,
  selectedSharing,
  isAcSelected,
  onSelectSharing,
  onToggleAc,
  onScheduleVisit,
  wardenPhone = '',
  onCall,
  onWhatsApp,
  aboutText,
  baseRent,
  acExtraCharge,
  securityDeposit,
  plans,
  sharingTypesText,
  hasAcSupport,
  hasNonAcSupport,
}: HostelDetailsSectionProps) {
  const { t } = useLanguage();
  const handleCall = () => {
    if (onCall) {
      onCall();
      return;
    }
    if (!wardenPhone) {
      Alert.alert(t('contact_owner'), t('owner_contact_not_available'));
      return;
    }
    const cleanNumber = wardenPhone.replace(/[^\d+]/g, '');
    Linking.openURL(`tel:${cleanNumber}`).catch(() => {
      Alert.alert(t('owner_contact_title'), t('owner_phone_colon', { phone: wardenPhone }));
    });
  };

  const handleWhatsApp = () => {
    if (onWhatsApp) {
      onWhatsApp();
      return;
    }
    if (!wardenPhone) {
      Alert.alert(t('contact_owner'), t('owner_whatsapp_not_available'));
      return;
    }
    const cleanDigits = wardenPhone.replace(/\D/g, '');
    Linking.openURL(`https://wa.me/${cleanDigits}`).catch(() => {
      Alert.alert(t('owner_whatsapp_title'), t('message_owner_at', { phone: wardenPhone }));
    });
  };

  return (
    <View style={s.container}>
      {/* 1. Main Hostel Details Card */}
      <View style={s.card}>
        {/* Title row with Call & WhatsApp icons inline */}
        <View style={s.titleRow}>
          <Text style={s.title} numberOfLines={1}>{title}</Text>

          <View style={s.inlineActions}>
            <TouchableOpacity
              style={s.roundCallBtn}
              activeOpacity={0.8}
              onPress={handleCall}
            >
              <Ionicons name="call" size={16} color="#7C3AED" />
            </TouchableOpacity>

            <TouchableOpacity
              style={s.roundWhatsAppBtn}
              activeOpacity={0.8}
              onPress={handleWhatsApp}
            >
              <Ionicons name="logo-whatsapp" size={18} color="#059669" />
            </TouchableOpacity>

            {statusBadge &&
              statusBadge !== 'Pending' &&
              statusBadge.toUpperCase() !== 'VACANT' ? (
              <View style={s.statusBadge}>
                <Text style={s.statusText}>{statusBadge}</Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={s.ownerRow}>
          <Ionicons name="shield-checkmark" size={16} color="#7C3AED" />
          <Text style={s.ownerText}>
            {localizePropertyCategory(category, t)} • {localizeOwnerDisplay(ownerName, t)}
          </Text>
        </View>

        {/* Price Row */}
        <View style={s.priceRow}>
          <View>
            <Text style={s.priceLabel}>{t('starting_from')}</Text>
            <Text style={s.priceValue}>
              ₹{(startingPrice && startingPrice > 0 ? startingPrice : (baseRent || monthlyPrice)).toLocaleString('en-IN')}
              <Text style={s.priceUnit}> {t('per_month')}</Text>
            </Text>
          </View>
        </View>

        {/* About Hostel placed under the price of the details card */}
        <View style={s.aboutUnderPriceWrap}>
          <Text style={s.aboutTitle}>{t('about_property_title', { title })}</Text>
          <Text style={s.aboutText}>
            {aboutText || t('welcome_about_default', { title })}
          </Text>
        </View>
      </View>

      {/* 2. Quick Stats Grid: 4 Small Cards */}
      <HostelQuickStatsGrid
        sharingTypes={sharingTypesText}
        securityDeposit={securityDeposit}
      />

      {/* 3. Room Sharing Plans & Pricing Tariffs */}
      <HostelRoomPlansSection
        selectedSharing={selectedSharing}
        isAcSelected={isAcSelected}
        onSelectSharing={onSelectSharing}
        onToggleAc={onToggleAc}
        baseRent={baseRent || monthlyPrice}
        acExtraCharge={acExtraCharge}
        plans={plans}
        hasAcSupport={hasAcSupport}
        hasNonAcSupport={hasNonAcSupport}
      />
    </View>
  );
}

export const DetailsSection = HostelDetailsSection;
export default DetailsSection;
