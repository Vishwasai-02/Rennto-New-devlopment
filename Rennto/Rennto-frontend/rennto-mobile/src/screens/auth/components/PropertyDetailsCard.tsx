import React from 'react';
import { View, Text, TextInput, Pressable, ActivityIndicator } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { styles, colors } from '../RegisterScreen.styles';
import { useLanguage } from '../../../utils/LanguageContext';
import { localizeFacilityName, localizePropertyCategory } from '../../../utils/translations/domainLabels';

export interface DetectedLocationData {
  place: string;
  pincode: string;
  city: string;
  state: string;
  lat: number;
  lon: number;
}

interface PropertyDetailsCardProps {
  selectedStayType: string;
  onOpenStayModal: () => void;
  propertyName: string;
  setPropertyName: (val: string) => void;
  location: string;
  setLocation: (val: string) => void;
  isLocating: boolean;
  onLocateExactPosition: () => void;
  onOpenMap: () => void;
  onOpenMapModal?: () => void;
  detectedLocation?: DetectedLocationData | null;
  stayCategory: string;
  onOpenCategoryModal: () => void;
  customFacility: string;
  setCustomFacility: (val: string) => void;
  onAddCustomFacility: () => void;
  facilitiesList: string[];
  selectedFacilities: string[];
  onToggleFacility: (facility: string) => void;
  basicRent: string;
  setBasicRent: (val: string) => void;
  deposit: string;
  setDeposit: (val: string) => void;
  acExtraCharge: string;
  setAcExtraCharge: (val: string) => void;
}

export const isAcFacility = (name: string): boolean => {
  const normalized = name.trim().toLowerCase();
  return (
    normalized === 'ac' ||
    normalized === 'a/c' ||
    normalized === 'air conditioner' ||
    normalized === 'air conditioning' ||
    /\bac\b/i.test(normalized) ||
    normalized.startsWith('ac ') ||
    normalized.endsWith(' ac')
  );
};

export function PropertyDetailsCard({
  selectedStayType,
  onOpenStayModal,
  propertyName,
  setPropertyName,
  location,
  setLocation,
  isLocating,
  onLocateExactPosition,
  onOpenMap,
  onOpenMapModal,
  stayCategory,
  onOpenCategoryModal,
  customFacility,
  setCustomFacility,
  onAddCustomFacility,
  facilitiesList,
  selectedFacilities,
  onToggleFacility,
  basicRent,
  setBasicRent,
  deposit,
  setDeposit,
  acExtraCharge,
  setAcExtraCharge,
}: PropertyDetailsCardProps) {
  const { t } = useLanguage();
  const localizedStayType =
    selectedStayType === 'Hostel'
      ? t('hostel_type')
      : selectedStayType === 'Apartment'
      ? t('apartment')
      : selectedStayType === 'Commercial Space'
      ? t('commercial_space')
      : selectedStayType;
  const typeNameLabel = selectedStayType ? t('stay_type_name_label', { type: localizedStayType }) : t('property_name');
  const typeCategoryLabel = selectedStayType ? t('stay_type_category_label', { type: localizedStayType }) : t('hostel_type_label');
  const hasAcFacility = selectedFacilities.some(isAcFacility);

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardIconBox}>
          <MaterialCommunityIcons name="office-building-outline" size={20} color={colors.purpleLight} />
        </View>
        <View style={styles.cardHeaderTextGroup}>
          <Text style={styles.cardTitle}>{t('stay_details')}</Text>
          <Text style={styles.cardSubtitle}>{t('provide_stay_info')}</Text>
        </View>
      </View>

      {/* Stay Type Dropdown */}
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>
          {t('stay_type')} <Text style={styles.requiredStar}>*</Text>
        </Text>
        <Pressable onPress={onOpenStayModal} style={styles.dropdownBox}>
          <View style={styles.fieldIconBox}>
            <MaterialCommunityIcons name="office-building-outline" size={17} color={colors.purpleLight} />
          </View>
          <Text style={selectedStayType ? styles.dropdownValue : styles.dropdownPlaceholder}>
            {localizedStayType || t('select_stay_type')}
          </Text>
          <Ionicons name="caret-down" size={16} color={colors.textSecondary} />
        </Pressable>
      </View>

      {selectedStayType ? (
        <>
          {/* Property Name */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{typeNameLabel}</Text>
            <View style={styles.plainInputBox}>
              <TextInput
                style={styles.textInput}
                placeholder={t('enter_type_name_placeholder', { typeName: typeNameLabel })}
                placeholderTextColor={colors.textPlaceholder}
                value={propertyName}
                onChangeText={setPropertyName}
              />
            </View>
          </View>

          {/* Location Field with Locate & Map Actions */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>
              {t('location')} <Text style={styles.requiredStar}>*</Text>
            </Text>
            <View style={styles.locationInputBox}>
              <Pressable
                onPress={onLocateExactPosition}
                style={styles.fieldIconBox}
                disabled={isLocating}
                accessibilityLabel={t('locate_exact_position')}
              >
                <Ionicons name="location-outline" size={18} color={colors.purpleLight} />
              </Pressable>
              <TextInput
                style={styles.textInput}
                placeholder={t('property_location_placeholder')}
                placeholderTextColor={colors.textPlaceholder}
                value={location}
                onChangeText={setLocation}
              />
              <Pressable
                onPress={onLocateExactPosition}
                style={styles.locationActionBtn}
                disabled={isLocating}
                accessibilityLabel={t('locate_exact_position')}
              >
                {isLocating ? (
                  <ActivityIndicator size="small" color={colors.cyanAccent} />
                ) : (
                  <MaterialCommunityIcons name="crosshairs-gps" size={20} color={colors.cyanAccent} />
                )}
              </Pressable>
              <Pressable
                onPress={onOpenMap || onOpenMapModal}
                style={styles.locationActionBtn}
                accessibilityLabel={t('open_location_in_map')}
              >
                <Ionicons name="map-outline" size={20} color={colors.purplePrimary} />
              </Pressable>
            </View>
          </View>

          {/* Category Type */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{typeCategoryLabel}</Text>
            <Pressable onPress={onOpenCategoryModal} style={styles.dropdownBoxNoIcon}>
              <Text style={styles.dropdownValue}>{localizePropertyCategory(stayCategory || 'Boys', t)}</Text>
              <Ionicons name="caret-down" size={16} color={colors.textSecondary} />
            </Pressable>
          </View>

          {/* Facilities */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{t('facilities')}</Text>
            <View style={styles.facilityAddRow}>
              <View style={styles.facilityInputBox}>
                <TextInput
                  style={styles.textInput}
                  placeholder={t('add_new_facility')}
                  placeholderTextColor={colors.textPlaceholder}
                  value={customFacility}
                  onChangeText={setCustomFacility}
                />
              </View>
              <Pressable onPress={onAddCustomFacility} style={styles.facilityPlusBtn}>
                <Ionicons name="add" size={24} color="#FFFFFF" />
              </Pressable>
            </View>

            {/* Facility Chips */}
            <View style={styles.facilitiesTagsWrap}>
              {facilitiesList.map((facility) => {
                const isSel = selectedFacilities.includes(facility);
                return (
                  <Pressable
                    key={facility}
                    onPress={() => onToggleFacility(facility)}
                    style={[styles.facilityChip, isSel && styles.facilityChipSelected]}
                  >
                    <Text style={[styles.facilityChipText, isSel && styles.facilityChipTextSelected]}>
                      {localizeFacilityName(facility, t)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            {/* AC Facility feedback badge */}
            {hasAcFacility && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 8, marginLeft: 2 }}>
                <MaterialCommunityIcons name="check-circle" size={14} color={colors.successGreen} style={{ marginRight: 5 }} />
                <Text style={{ fontSize: 12, color: colors.purplePrimary, fontWeight: '600' }}>
                  {t('ac_facility_selected_note')}
                </Text>
              </View>
            )}
          </View>

          {/* Basic Rent */}
          <View style={styles.fieldGroup}>
            <Text style={styles.fieldLabel}>{t('basic_rent_amount_label')}</Text>
            <View style={styles.rentInputBox}>
              <Text style={styles.rentCurrencySymbol}>₹</Text>
              <TextInput
                style={styles.rentTextInput}
                value={basicRent}
                onChangeText={setBasicRent}
                placeholder="0"
                placeholderTextColor={colors.textPlaceholder}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Deposit Amount */}
          <View style={hasAcFacility ? styles.fieldGroup : [styles.fieldGroup, { marginBottom: 4 }]}>
            <Text style={styles.fieldLabel}>{t('deposit_amount_label')}</Text>
            <View style={styles.rentInputBox}>
              <Text style={styles.rentCurrencySymbol}>₹</Text>
              <TextInput
                style={styles.rentTextInput}
                value={deposit}
                onChangeText={setDeposit}
                placeholder="0"
                placeholderTextColor={colors.textPlaceholder}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Extra Charge for AC */}
          {hasAcFacility && (
            <View style={[styles.fieldGroup, { marginBottom: 4 }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 8 }}>
                <MaterialCommunityIcons name="air-conditioner" size={18} color={colors.purplePrimary} style={{ marginRight: 6 }} />
                <Text style={styles.fieldLabel}>{t('extra_charge_ac')}</Text>
              </View>
              <View style={styles.rentInputBox}>
                <Text style={styles.rentCurrencySymbol}>₹</Text>
                <TextInput
                  style={styles.rentTextInput}
                  value={acExtraCharge}
                  onChangeText={setAcExtraCharge}
                  placeholder="0"
                  placeholderTextColor={colors.textPlaceholder}
                  keyboardType="numeric"
                />
              </View>
            </View>
          )}
        </>
      ) : (
        <View style={styles.secureBanner}>
          <View style={styles.secureBadgeCircle}>
            <MaterialCommunityIcons name="shield" size={22} color="#FFFFFF" />
          </View>
          <View style={styles.secureTextGroup}>
            <Text style={styles.secureTitle}>{t('secure_registration')}</Text>
            <Text style={styles.secureDescription}>{t('bank_level_encryption_desc')}</Text>
          </View>
        </View>
      )}
    </View>
  );
}

