import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
  LayoutChangeEvent,
  StyleProp,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useLanguage } from '../../../../utils/LanguageContext';
import { EditProfileFieldKey, GENDER_OPTIONS } from './tenantProfileValidation';

export interface EditProfileFormStyles {
  fieldGroup: StyleProp<ViewStyle>;
  lastFieldGroup: StyleProp<ViewStyle>;
  labelRow: StyleProp<ViewStyle>;
  fieldLabel: StyleProp<TextStyle>;
  fieldLabelInline: StyleProp<TextStyle>;
  countBadgeError: StyleProp<TextStyle>;
  countBadgeSuccess: StyleProp<TextStyle>;
  countBadgeMuted: StyleProp<TextStyle>;
  input: StyleProp<TextStyle>;
  multilineInput: StyleProp<TextStyle>;
  inputWrap: StyleProp<ViewStyle>;
  inputInner: StyleProp<TextStyle>;
  inputError: StyleProp<TextStyle>;
  inputWrapError: StyleProp<ViewStyle>;
  inputSuccess: StyleProp<ViewStyle>;
  phoneIcon?: StyleProp<TextStyle>;
  errorRow?: StyleProp<ViewStyle>;
  errorText: StyleProp<TextStyle>;
  helperText: StyleProp<TextStyle>;
  genderRow: StyleProp<ViewStyle>;
  genderPill: StyleProp<ViewStyle>;
  genderPillSelected: StyleProp<ViewStyle>;
  genderPillText: StyleProp<TextStyle>;
  genderPillTextSelected: StyleProp<TextStyle>;
  actionsRow: StyleProp<ViewStyle>;
  cancelBtn: StyleProp<ViewStyle>;
  cancelBtnText: StyleProp<TextStyle>;
  saveBtn: StyleProp<ViewStyle>;
  saveBtnDisabled: StyleProp<ViewStyle>;
  saveBtnText: StyleProp<TextStyle>;
}

export interface TenantEditProfileFormFieldsProps {
  styles: EditProfileFormStyles;
  fullName: string;
  nameError: string;
  emergencyContact: string;
  emergencyError: string;
  gender: string;
  occupation: string;
  permanentAddress: string;
  aadhaarNumber: string;
  aadhaarError?: string;
  isSaving: boolean;
  emergencyInputRef: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
  occupationInputRef: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
  addressInputRef: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
  aadhaarInputRef: React.RefObject<React.ComponentRef<typeof TextInput> | null>;
  onFullNameChange: (text: string) => void;
  onEmergencyChange: (text: string) => void;
  onEmergencyBlur: () => void;
  onEmergencyClear: () => void;
  onGenderChange: (value: string) => void;
  onOccupationChange: (text: string) => void;
  onAddressChange: (text: string) => void;
  onAadhaarChange: (text: string) => void;
  onFieldLayout: (fieldKey: EditProfileFieldKey, event: LayoutChangeEvent) => void;
  onFieldFocus: (fieldKey: EditProfileFieldKey) => void;
  onFieldBlur?: (fieldKey: EditProfileFieldKey) => void;
  onAddressContentSizeChange?: () => void;
  onCancel: () => void;
  onSave: () => void;
  showNameRequiredBadge?: boolean;
  showEmergencyPhoneIcon?: boolean;
  showErrorIcons?: boolean;
  invalidBadgeLabel?: string;
  emergencyHelperText?: string;
  occupationPlaceholder?: string;
  addressPlaceholder?: string;
  addressLines?: number;
  aadhaarPlaceholder?: string;
  aadhaarHelperText?: string;
  saveLabel?: string;
  showSaveCheckIcon?: boolean;
}

export const TenantEditProfileFormFields: React.FC<TenantEditProfileFormFieldsProps> = ({
  styles,
  fullName,
  nameError,
  emergencyContact,
  emergencyError,
  gender,
  occupation,
  permanentAddress,
  aadhaarNumber,
  aadhaarError,
  isSaving,
  emergencyInputRef,
  occupationInputRef,
  addressInputRef,
  aadhaarInputRef,
  onFullNameChange,
  onEmergencyChange,
  onEmergencyBlur,
  onEmergencyClear,
  onGenderChange,
  onOccupationChange,
  onAddressChange,
  onAadhaarChange,
  onFieldLayout,
  onFieldFocus,
  onFieldBlur,
  onAddressContentSizeChange,
  onCancel,
  onSave,
  showNameRequiredBadge = false,
  showEmergencyPhoneIcon = false,
  showErrorIcons = false,
  invalidBadgeLabel,
  emergencyHelperText,
  occupationPlaceholder,
  addressPlaceholder,
  addressLines,
  aadhaarPlaceholder,
  aadhaarHelperText,
  saveLabel,
  showSaveCheckIcon = false,
}) => {
  const { t } = useLanguage();
  const resolvedInvalidBadge = invalidBadgeLabel || t('invalid_short');
  const resolvedOccupationPlaceholder = occupationPlaceholder || t('occupation_placeholder');
  const resolvedAddressPlaceholder = addressPlaceholder || t('address_placeholder');
  const resolvedAadhaarPlaceholder = aadhaarPlaceholder || t('aadhaar_uidai_placeholder');
  const resolvedSaveLabel = saveLabel || t('save_changes');
  const localizeGender = (opt: string) => {
    const low = opt.toLowerCase();
    if (low === 'male') return t('gender_male');
    if (low === 'female') return t('gender_female');
    return t('gender_other');
  };
  const renderErrorMessage = (message?: string) => {
    if (!message) return null;
    if (showErrorIcons && styles.errorRow) {
      return (
        <View style={styles.errorRow}>
          <Feather name="alert-circle" size={13} color="#DC2626" />
          <Text style={styles.errorText}>{message}</Text>
        </View>
      );
    }
    return <Text style={styles.errorText}>{message}</Text>;
  };

  return (
    <>
      {/* 1. Full Name */}
      <View
        style={styles.fieldGroup}
        onLayout={(e) => onFieldLayout('fullName', e)}
      >
        <View style={styles.labelRow}>
          <Text style={styles.fieldLabelInline}>{t('full_name_req')}</Text>
          {showNameRequiredBadge && Boolean(nameError) && (
            <Text style={styles.countBadgeError}>{t('required_title')}</Text>
          )}
        </View>
        <TextInput
          style={[styles.input, nameError ? styles.inputError : null]}
          value={fullName}
          onChangeText={onFullNameChange}
          onFocus={() => onFieldFocus('fullName')}
          onBlur={() => onFieldBlur?.('fullName')}
          placeholder={t('enter_full_name_placeholder')}
          placeholderTextColor="#94A3B8"
          autoCapitalize="words"
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => emergencyInputRef.current?.focus()}
        />
        {renderErrorMessage(nameError)}
      </View>

      {/* 2. Emergency Contact */}
      <View
        style={styles.fieldGroup}
        onLayout={(e) => onFieldLayout('emergencyContact', e)}
      >
        <View style={styles.labelRow}>
          <Text style={styles.fieldLabelInline}>{t('emergency_contact_req')}</Text>
          {emergencyError ? (
            <Text style={styles.countBadgeError}>
              {emergencyContact.length > 0 && emergencyContact.length < 10
                ? t('digits_count', { count: String(emergencyContact.length) })
                : resolvedInvalidBadge}
            </Text>
          ) : emergencyContact.length === 10 ? (
            <Text style={styles.countBadgeSuccess}>{`${t('ten_digits_verified')} ✓`}</Text>
          ) : (
            <Text style={styles.countBadgeMuted}>{emergencyContact.length}/10</Text>
          )}
        </View>
        <View
          style={[
            styles.inputWrap,
            emergencyError
              ? styles.inputWrapError
              : emergencyContact.length === 10
              ? styles.inputSuccess
              : null,
          ]}
        >
          {showEmergencyPhoneIcon && (
            <Feather
              name="phone-call"
              size={16}
              color={
                emergencyError
                  ? '#EF4444'
                  : emergencyContact.length === 10
                  ? '#16A34A'
                  : '#64748B'
              }
              style={styles.phoneIcon}
            />
          )}
          <TextInput
            ref={emergencyInputRef}
            style={styles.inputInner}
            value={emergencyContact}
            onChangeText={onEmergencyChange}
            onFocus={() => onFieldFocus('emergencyContact')}
            onBlur={() => {
              onEmergencyBlur();
              onFieldBlur?.('emergencyContact');
            }}
            placeholder={t('enter_10_digit_mobile')}
            placeholderTextColor="#94A3B8"
            keyboardType="number-pad"
            maxLength={10}
            returnKeyType="next"
            blurOnSubmit={false}
            onSubmitEditing={() => occupationInputRef.current?.focus()}
          />
          {emergencyContact.length > 0 && (
            <TouchableOpacity
              onPress={onEmergencyClear}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Feather name="x-circle" size={16} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
        {emergencyHelperText ? (
          <Text style={styles.helperText}>{emergencyHelperText}</Text>
        ) : null}
        {renderErrorMessage(emergencyError)}
      </View>

      {/* 3. Gender Selection */}
      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>{t('gender')}</Text>
        <View style={styles.genderRow}>
          {GENDER_OPTIONS.map((option) => {
            const selected = gender.toLowerCase() === option.toLowerCase();
            return (
              <TouchableOpacity
                key={option}
                style={[styles.genderPill, selected && styles.genderPillSelected]}
                activeOpacity={0.75}
                onPress={() => onGenderChange(option)}
              >
                <Text
                  style={[
                    styles.genderPillText,
                    selected && styles.genderPillTextSelected,
                  ]}
                >
                  {localizeGender(option)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* 4. Occupation / College */}
      <View
        style={styles.fieldGroup}
        onLayout={(e) => onFieldLayout('occupation', e)}
      >
        <Text style={styles.fieldLabel}>{t('occupation_college')}</Text>
        <TextInput
          ref={occupationInputRef}
          style={styles.input}
          value={occupation}
          onChangeText={onOccupationChange}
          onFocus={() => onFieldFocus('occupation')}
          onBlur={() => onFieldBlur?.('occupation')}
          placeholder={resolvedOccupationPlaceholder}
          placeholderTextColor="#94A3B8"
          autoCapitalize="words"
          returnKeyType="next"
          blurOnSubmit={false}
          onSubmitEditing={() => addressInputRef.current?.focus()}
        />
      </View>

      {/* 5. Permanent Home Address */}
      <View
        style={styles.fieldGroup}
        onLayout={(e) => onFieldLayout('permanentAddress', e)}
      >
        <Text style={styles.fieldLabel}>{t('permanent_home_address')}</Text>
        <TextInput
          ref={addressInputRef}
          style={[styles.input, styles.multilineInput]}
          value={permanentAddress}
          onChangeText={onAddressChange}
          onFocus={() => onFieldFocus('permanentAddress')}
          onBlur={() => onFieldBlur?.('permanentAddress')}
          onContentSizeChange={onAddressContentSizeChange}
          placeholder={resolvedAddressPlaceholder}
          placeholderTextColor="#94A3B8"
          multiline
          numberOfLines={addressLines}
          scrollEnabled={false}
          textAlignVertical="top"
        />
      </View>

      {/* 6. Aadhaar Number */}
      <View
        style={[styles.fieldGroup, styles.lastFieldGroup]}
        onLayout={(e) => onFieldLayout('aadhaarNumber', e)}
      >
        <Text style={styles.fieldLabel}>{t('aadhaar_12_digit_label')}</Text>
        <TextInput
          ref={aadhaarInputRef}
          style={[styles.input, aadhaarError ? styles.inputError : null]}
          value={aadhaarNumber}
          onChangeText={onAadhaarChange}
          onFocus={() => onFieldFocus('aadhaarNumber')}
          onBlur={() => onFieldBlur?.('aadhaarNumber')}
          placeholder={resolvedAadhaarPlaceholder}
          placeholderTextColor="#94A3B8"
          keyboardType="number-pad"
          maxLength={12}
          returnKeyType="done"
          onSubmitEditing={() => Keyboard.dismiss()}
        />
        {aadhaarHelperText ? (
          <Text style={styles.helperText}>{aadhaarHelperText}</Text>
        ) : null}
        {renderErrorMessage(aadhaarError)}
      </View>

      {/* Actions Row */}
      <View style={styles.actionsRow}>
        <TouchableOpacity
          style={styles.cancelBtn}
          onPress={onCancel}
          disabled={isSaving}
          activeOpacity={0.75}
        >
          <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.saveBtn, isSaving && styles.saveBtnDisabled]}
          onPress={onSave}
          disabled={isSaving}
          activeOpacity={0.85}
        >
          {isSaving ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              {showSaveCheckIcon && (
                <Feather name="check" size={17} color="#FFFFFF" />
              )}
              <Text style={styles.saveBtnText}>{resolvedSaveLabel}</Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </>
  );
};
