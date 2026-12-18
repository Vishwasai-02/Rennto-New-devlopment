import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from '../TenantStayScreen.styles';
import {
  localizePropertyCategory,
  localizeFacilityName,
  localizeFloorText,
  localizeRoomText,
  localizeBedText,
  localizeSharingText,
} from '../../../../../utils/translations/domainLabels';

export interface TenantStayDetailsCardProps {
  stayDetails: any;
  t: (key: string, params?: Record<string, string | number>) => string;
  onCallWarden: () => void;
  onWhatsAppWarden: () => void;
}

export const TenantStayDetailsCard: React.FC<TenantStayDetailsCardProps> = ({
  stayDetails,
  t,
  onCallWarden,
  onWhatsAppWarden,
}) => {
  return (
    <>
      <View style={s.sectionHeader}>
        <Text style={s.sectionTitle}>
          {t('registered_stay_details') || 'Registered Stay Details'}
        </Text>
        {stayDetails.stayCategory && (
          <Text style={s.sectionBadge}>{localizePropertyCategory(stayDetails.stayCategory, t)}</Text>
        )}
      </View>

      <View style={s.registeredCard}>
        <View style={s.imageBannerWrap}>
          <Image
            source={
              typeof stayDetails.image === 'string' && stayDetails.image.trim() !== ''
                ? { uri: stayDetails.image }
                : require('../../../../../../assets/images/property_hostel_banner.jpg')
            }
            style={s.imageBanner}
            resizeMode="cover"
          />
          <View style={s.imageOverlayGradient} />
          <View style={s.imageVerifiedBadge}>
            <Ionicons name="shield-checkmark" size={13} color="#059669" />
            <Text style={s.imageVerifiedText}>
              {t('verified_resident') || 'Verified Resident'}
            </Text>
          </View>
          {stayDetails.stayCategory && (
            <View style={s.imageCategoryBadge}>
              <Text style={s.imageCategoryText}>{localizePropertyCategory(stayDetails.stayCategory, t)}</Text>
            </View>
          )}
        </View>

        <View style={s.registeredCardBody}>
          <Text style={s.hostelTitle}>
            {stayDetails.hostelName || stayDetails.title || t('hostel_stay')}
          </Text>
          {stayDetails.address && (
            <View style={s.hostelAddressRow}>
              <Ionicons name="location-outline" size={14} color="#64748B" />
              <Text style={s.hostelAddress} numberOfLines={1}>
                {stayDetails.address}
              </Text>
            </View>
          )}

          <View style={s.allocationGrid}>
            <View style={[s.allocationBox, s.allocationBoxHighlight]}>
              <View style={s.allocationIconRow}>
                <Ionicons name="business-outline" size={13} color="#6D28D9" />
                <Text style={s.allocationLabel}>{t('room') || 'Room'}</Text>
              </View>
              <Text style={s.allocationValue}>
                {stayDetails.roomNumber ? localizeRoomText(stayDetails.roomNumber, t) : t('room_na')}
              </Text>
              <Text style={s.allocationSub}>
                {stayDetails.floor ? localizeFloorText(stayDetails.floor, t) : t('floor_na')}
              </Text>
            </View>

            <View style={s.allocationBox}>
              <View style={s.allocationIconRow}>
                <Ionicons name="bed-outline" size={13} color="#475569" />
                <Text style={s.allocationLabel}>{t('bed_and_sharing') || 'Bed & Sharing'}</Text>
              </View>
              <Text style={s.allocationValue}>
                {stayDetails.bedNumber ? localizeBedText(stayDetails.bedNumber, t) : t('bed_na')}
              </Text>
              <Text style={s.allocationSub}>
                {stayDetails.sharingType
                  ? `${localizeSharingText(stayDetails.sharingType, t)}${stayDetails.roomAcType ? ` • ${localizeSharingText(stayDetails.roomAcType, t)}` : ''}`
                  : (stayDetails.roomAcType ? localizeSharingText(stayDetails.roomAcType, t) : t('not_available_short'))}
              </Text>
            </View>
          </View>

          {stayDetails.checkInDate && (
            <View style={s.checkInHighlightCard}>
              <View style={s.checkInRow}>
                <View style={s.checkInCol}>
                  <View style={s.checkInHeaderRow}>
                    <Ionicons name="calendar-outline" size={13} color="#047857" />
                    <Text style={s.checkInLabel}>
                      {t('check_in_date') || 'Check-in Date'}
                    </Text>
                  </View>
                  <Text style={s.checkInDateText}>📅 {stayDetails.checkInDate}</Text>
                </View>
                {stayDetails.tenancyDuration && stayDetails.tenancyDuration !== '11 Months Agreement' && (
                  <View style={s.tenancyPill}>
                    <Text style={s.tenancyPillText}>{stayDetails.tenancyDuration}</Text>
                  </View>
                )}
              </View>

              <View style={s.checkInMetaRow}>
                {stayDetails.securityDeposit && (
                  <Text style={s.checkInMetaText}>
                    🛡️ {t('deposit') || 'Deposit'}: {stayDetails.securityDeposit}
                  </Text>
                )}
                {stayDetails.noticePeriod && (
                  <Text style={s.checkInMetaText}>⏳ {stayDetails.noticePeriod}</Text>
                )}
              </View>
            </View>
          )}

          {/* Included Facilities & Amenities */}
          {Array.isArray(stayDetails.facilities) && stayDetails.facilities.length > 0 && (
            <View style={{ marginTop: 12, marginBottom: 12, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#F1F5F9' }}>
              <Text style={{ fontSize: 11, fontWeight: '700', color: '#64748B', textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 8 }}>
                {t('facilities') || 'Included Facilities & Amenities'}
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                {stayDetails.facilities.map((facility: string, idx: number) => (
                  <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: '#F0FDF4', paddingHorizontal: 9, paddingVertical: 5, borderRadius: 8, borderWidth: 1, borderColor: '#DCFCE7' }}>
                    <Ionicons name="checkmark-circle" size={13} color="#16A34A" />
                    <Text style={{ fontSize: 11.5, fontWeight: '600', color: '#15803D' }}>
                      {localizeFacilityName(facility, t)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {stayDetails.wardenName && (
            <View style={s.wardenRow}>
              <View style={s.wardenInfo}>
                <View style={s.wardenAvatar}>
                  <Ionicons name="person" size={16} color="#6D28D9" />
                </View>
                <View>
                  <Text style={s.wardenName}>
                    {t('warden') || 'Warden'}: {stayDetails.wardenName}
                  </Text>
                  {stayDetails.wardenPhone && (
                    <Text style={s.wardenPhone}>{stayDetails.wardenPhone}</Text>
                  )}
                </View>
              </View>
              {stayDetails.wardenPhone && (
                <View style={s.contactBtnsRow}>
                  <TouchableOpacity
                    style={s.contactCircleBtn}
                    onPress={onCallWarden}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="call" size={15} color="#6D28D9" />
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[s.contactCircleBtn, s.whatsappBtn]}
                    onPress={onWhatsAppWarden}
                    activeOpacity={0.8}
                  >
                    <Ionicons name="logo-whatsapp" size={15} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              )}
            </View>
          )}
        </View>
      </View>
    </>
  );
};
