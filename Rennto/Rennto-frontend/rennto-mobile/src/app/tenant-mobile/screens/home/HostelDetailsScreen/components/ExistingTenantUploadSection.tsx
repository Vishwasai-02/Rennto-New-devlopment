import React from 'react';
import { View, Text, TextInput, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from '../HostelBookNowModals.styles';
import { useLanguage } from '../../../../../../utils/LanguageContext';

export interface ExistingTenantUploadSectionProps {
  aadharId: string;
  setAadharId: (id: string) => void;
  aadharFrontFile: { uri: string; name: string } | null;
  aadharBackFile: { uri: string; name: string } | null;
  paymentFile: { uri: string; name: string } | null;
  onPickDocument: (type: 'aadharFront' | 'aadharBack' | 'payment') => void;
}

export function ExistingTenantUploadSection({
  aadharId,
  setAadharId,
  aadharFrontFile,
  aadharBackFile,
  paymentFile,
  onPickDocument,
}: ExistingTenantUploadSectionProps) {
  const { t } = useLanguage();

  return (
    <View
      style={[
        s.fieldSection,
        { borderTopWidth: 1, borderTopColor: '#F1F5F9', paddingTop: 16 },
      ]}
    >
      <Text style={s.fieldLabel}>{t('step5_upload_identity_payment_proof')}</Text>

      {/* Aadhaar ID Input */}
      <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E293B', marginBottom: 6 }}>
        {t('aadhaar_id_req_label')}
      </Text>
      <TextInput
        style={[s.inputBox, { marginBottom: 14 }]}
        placeholder={t('enter_12_digit_aadhaar')}
        placeholderTextColor="#94A3B8"
        keyboardType="numeric"
        maxLength={12}
        value={aadharId}
        onChangeText={(text) => setAadharId(text.replace(/[^0-9]/g, ''))}
      />

      {/* Upload Aadhaar Front Card Image */}
      <Text style={{ fontSize: 13, fontWeight: '700', color: '#1E293B', marginBottom: 6 }}>
        {t('aadhaar_front_photo_req')}
      </Text>
      <TouchableOpacity
        style={[s.uploadButton, aadharFrontFile && s.uploadButtonActive, { marginBottom: 14 }]}
        activeOpacity={0.75}
        onPress={() => onPickDocument('aadharFront')}
      >
        <View style={s.uploadContentRow}>
          <Ionicons
            name={aadharFrontFile ? 'checkmark-circle' : 'cloud-upload-outline'}
            size={22}
            color={aadharFrontFile ? '#16A34A' : '#7C3AED'}
          />
          <Text
            style={[s.uploadText, aadharFrontFile && s.uploadTextActive]}
            numberOfLines={1}
          >
            {aadharFrontFile ? aadharFrontFile.name : t('choose_aadhaar_front_photo')}
          </Text>
        </View>
      </TouchableOpacity>

      {/* Upload Payment Proof Image */}
      <Text
        style={{
          fontSize: 13,
          fontWeight: '700',
          color: '#1E293B',
          marginBottom: 6,
        }}
      >
        {t('recent_rent_deposit_proof_req')}
      </Text>
      <TouchableOpacity
        style={[s.uploadButton, paymentFile && s.uploadButtonActive]}
        activeOpacity={0.75}
        onPress={() => onPickDocument('payment')}
      >
        <View style={s.uploadContentRow}>
          <Ionicons
            name={paymentFile ? 'checkmark-circle' : 'receipt-outline'}
            size={22}
            color={paymentFile ? '#16A34A' : '#7C3AED'}
          />
          <Text
            style={[s.uploadText, paymentFile && s.uploadTextActive]}
            numberOfLines={1}
          >
            {paymentFile ? paymentFile.name : t('choose_payment_screenshot_receipt')}
          </Text>
        </View>
      </TouchableOpacity>
    </View>
  );
}
