import React from 'react';
import { View, Text, TextInput, Pressable } from 'react-native';
import { Feather, FontAwesome5, Ionicons } from '@expo/vector-icons';
import { styles, colors } from '../RegisterScreen.styles';
import { formatAndValidateId } from '../../../validation/idValidation';
import { useLanguage } from '../../../utils/LanguageContext';

interface OwnerDetailsCardProps {
  ownerName: string;
  setOwnerName: (val: string) => void;
  selectedIdType: string;
  onOpenIdModal: () => void;
  idNumber: string;
  setIdNumber: (val: string) => void;
  lockOwnerName?: boolean;
  lockKyc?: boolean;
}

export function OwnerDetailsCard({
  ownerName,
  setOwnerName,
  selectedIdType,
  onOpenIdModal,
  idNumber,
  setIdNumber,
  lockOwnerName = false,
  lockKyc = false,
}: OwnerDetailsCardProps) {
  const { t } = useLanguage();
  const idValidation = formatAndValidateId(selectedIdType, idNumber, t);
  const hasIdInput = idNumber.trim().length > 0;
  const localizedIdType =
    selectedIdType === 'Aadhaar Card'
      ? t('aadhaar_card')
      : selectedIdType === 'PAN Card'
      ? t('pan_card')
      : selectedIdType === 'Voter ID'
      ? t('voter_id')
      : selectedIdType;

  return (
    <View style={styles.card}>
      <View style={styles.cardHeader}>
        <View style={styles.cardIconBox}>
          <Feather name="user" size={20} color={colors.purpleLight} />
        </View>
        <View style={styles.cardHeaderTextGroup}>
          <Text style={styles.cardTitle}>{t('owner_details')}</Text>
          <Text style={styles.cardSubtitle}>{t('provide_owner_info')}</Text>
        </View>
      </View>

      <View style={styles.fieldGroup}>
        <Text style={styles.fieldLabel}>
          {t('owner_full_name')} <Text style={styles.requiredStar}>*</Text>
        </Text>
        <View style={[styles.inputBox, lockOwnerName && { backgroundColor: '#F3F4F6', opacity: 0.85 }]}>
          <View style={styles.fieldIconBox}>
            <Feather name="user" size={17} color={colors.purpleLight} />
          </View>
          <TextInput
            style={styles.textInput}
            placeholder={t('enter_owner_full_name')}
            placeholderTextColor={colors.textPlaceholder}
            value={ownerName}
            onChangeText={setOwnerName}
            editable={!lockOwnerName}
            autoCapitalize="words"
          />
          {lockOwnerName ? (
            <Ionicons name="lock-closed" size={16} color={colors.textSecondary} />
          ) : null}
        </View>
      </View>

      <View style={[styles.fieldGroup, { marginBottom: selectedIdType ? 14 : 4 }]}>
        <Text style={styles.fieldLabel}>
          {t('identity_proof_type')} <Text style={styles.requiredStar}>*</Text>
        </Text>
        <Pressable
          onPress={onOpenIdModal}
          disabled={lockKyc}
          style={[styles.dropdownBox, lockKyc && { backgroundColor: '#F3F4F6', opacity: 0.85 }]}
        >
          <View style={styles.fieldIconBox}>
            <FontAwesome5 name="id-card" size={15} color={colors.purpleLight} />
          </View>
          <Text style={selectedIdType ? styles.dropdownValue : styles.dropdownPlaceholder}>
            {localizedIdType || t('select_id_type')}
          </Text>
          <Ionicons
            name={lockKyc ? 'lock-closed' : 'caret-down'}
            size={16}
            color={colors.textSecondary}
          />
        </Pressable>
      </View>

      {selectedIdType ? (
        <View style={[styles.fieldGroup, { marginBottom: 4 }]}>
          <Text style={styles.fieldLabel}>
            {t('id_type_number_label', { type: localizedIdType })} <Text style={styles.requiredStar}>*</Text>
          </Text>
          <View
            style={[
              styles.inputBox,
              hasIdInput && (idValidation.isValid ? styles.inputBoxValid : styles.inputBoxError),
              lockKyc && { backgroundColor: '#F3F4F6', opacity: 0.85 },
            ]}
          >
            <View style={styles.fieldIconBox}>
              <FontAwesome5 name="hashtag" size={15} color={colors.purpleLight} />
            </View>
            <TextInput
              style={styles.textInput}
              placeholder={idValidation.placeholder}
              placeholderTextColor={colors.textPlaceholder}
              value={idNumber}
              onChangeText={(val) => setIdNumber(formatAndValidateId(selectedIdType, val).formatted)}
              editable={!lockKyc}
              keyboardType={idValidation.keyboardType}
              maxLength={idValidation.maxLength}
              autoCapitalize="characters"
            />
            {lockKyc ? (
              <Ionicons name="lock-closed" size={16} color={colors.textSecondary} />
            ) : hasIdInput ? (
              <Ionicons
                name={idValidation.isValid ? 'checkmark-circle' : 'alert-circle'}
                size={18}
                color={idValidation.isValid ? colors.successGreen : colors.dangerRed}
              />
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

