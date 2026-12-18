import React, { memo, useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { EnrichedTenant } from '../hooks/aadhaarDownloadUtils';
import { styles } from '../OwnerTenantDetailsScreen.styles';

interface TenantAadhaarModalProps {
  tenant: EnrichedTenant | null;
  aadhaarNumber: string;
  aadhaarFrontUri: string;
  aadhaarBackUri: string;
  saving: boolean;
  onClose: () => void;
  onChangeAadhaarNumber: (text: string) => void;
  onPickPhoto: (side: 'front' | 'back') => void;
  onSave: () => void;
}

const isValidImageSource = (uri?: string): boolean => {
  if (!uri || typeof uri !== 'string') return false;
  const trimmed = uri.trim();
  if (trimmed.length < 10 || trimmed.startsWith('dummy_')) return false;
  return (
    trimmed.startsWith('data:image') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('file://') ||
    trimmed.startsWith('content://')
  );
};

export const TenantAadhaarModal = memo(function TenantAadhaarModal({
  tenant,
  aadhaarNumber,
  aadhaarFrontUri,
  aadhaarBackUri,
  saving,
  onClose,
  onChangeAadhaarNumber,
  onPickPhoto,
  onSave,
}: TenantAadhaarModalProps) {
  const { t } = useLanguage();
  const [selectedSide, setSelectedSide] = useState<'front' | 'back'>('front');
  const [fullPreviewUri, setFullPreviewUri] = useState<string | null>(null);
  const [frontErr, setFrontErr] = useState(false);
  const [backErr, setBackErr] = useState(false);

  useEffect(() => {
    if (tenant) {
      setSelectedSide(aadhaarFrontUri || !aadhaarBackUri ? 'front' : 'back');
      setFrontErr(false);
      setBackErr(false);
      setFullPreviewUri(null);
    }
  }, [tenant, aadhaarFrontUri, aadhaarBackUri]);

  const activeUri = selectedSide === 'front' ? aadhaarFrontUri : aadhaarBackUri;
  const hasErr = selectedSide === 'front' ? frontErr : backErr;
  const canShowActive = isValidImageSource(activeUri) && !hasErr;
  const isVacated = Boolean(tenant?.isVacated || tenant?.status === 'Vacated');

  return (
    <Modal
      visible={Boolean(tenant)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <View style={styles.modalSheet}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <Text style={styles.modalTitle} numberOfLines={1}>
                {tenant?.name || t('tenant_details')}
              </Text>
              <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '600', marginTop: 2 }}>
                {t('aadhaar_documents_preview')}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeCircle} onPress={onClose}>
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Front / Back Toggle Switcher */}
            <View
              style={{
                flexDirection: 'row',
                backgroundColor: '#F1F5F9',
                borderRadius: 12,
                padding: 4,
                gap: 6,
                marginBottom: 12,
              }}
            >
              <TouchableOpacity
                onPress={() => setSelectedSide('front')}
                activeOpacity={0.8}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 9,
                  borderRadius: 9,
                  backgroundColor: selectedSide === 'front' ? '#FFFFFF' : 'transparent',
                }}
              >
                <Ionicons
                  name="image-outline"
                  size={15}
                  color={selectedSide === 'front' ? '#6D28D9' : '#64748B'}
                />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: selectedSide === 'front' ? '#6D28D9' : '#64748B',
                  }}
                >
                  {t('front_side_label')}
                </Text>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: isValidImageSource(aadhaarFrontUri) ? '#16A34A' : '#CBD5E1',
                  }}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => setSelectedSide('back')}
                activeOpacity={0.8}
                style={{
                  flex: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 6,
                  paddingVertical: 9,
                  borderRadius: 9,
                  backgroundColor: selectedSide === 'back' ? '#FFFFFF' : 'transparent',
                }}
              >
                <Ionicons
                  name="image-outline"
                  size={15}
                  color={selectedSide === 'back' ? '#6D28D9' : '#64748B'}
                />
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: '700',
                    color: selectedSide === 'back' ? '#6D28D9' : '#64748B',
                  }}
                >
                  {t('back_side_label')}
                </Text>
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: isValidImageSource(aadhaarBackUri) ? '#16A34A' : '#CBD5E1',
                  }}
                />
              </TouchableOpacity>
            </View>

            {/* Active Aadhaar Document Preview */}
            {canShowActive ? (
              <TouchableOpacity
                activeOpacity={0.9}
                onPress={() => setFullPreviewUri(activeUri)}
                style={{
                  borderRadius: 14,
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: '#DDD6FE',
                  backgroundColor: '#F8FAFC',
                  marginBottom: 14,
                }}
              >
                <Image
                  source={{ uri: activeUri }}
                  style={[styles.aadhaarPreviewImage, { marginBottom: 0 }]}
                  resizeMode="contain"
                  onError={() => {
                    if (selectedSide === 'front') setFrontErr(true);
                    else setBackErr(true);
                  }}
                />
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    backgroundColor: '#F5F3FF',
                  }}
                >
                  <Text style={{ fontSize: 12, fontWeight: '700', color: '#5B21B6' }}>
                    {selectedSide === 'front' ? t('aadhaar_front_side_label') : t('aadhaar_back_side_label')}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                    <Ionicons name="expand-outline" size={14} color="#6D28D9" />
                    <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#6D28D9' }}>
                      {t('tap_to_zoom')}
                    </Text>
                  </View>
                </View>
              </TouchableOpacity>
            ) : (
              <View
                style={{
                  borderRadius: 14,
                  borderWidth: 1.5,
                  borderStyle: 'dashed',
                  borderColor: '#CBD5E1',
                  backgroundColor: '#F8FAFC',
                  paddingVertical: 28,
                  paddingHorizontal: 16,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginBottom: 14,
                }}
              >
                <Ionicons name="document-outline" size={32} color="#94A3B8" />
                <Text
                  style={{
                    fontSize: 13.5,
                    fontWeight: '700',
                    color: '#475569',
                    marginTop: 8,
                    textAlign: 'center',
                  }}
                >
                  {selectedSide === 'front'
                    ? t('no_aadhaar_front_uploaded')
                    : t('no_aadhaar_back_uploaded')}
                </Text>
              </View>
            )}

            <Text style={styles.inputLabel}>{t('aadhaar_number_12_digits')}</Text>
            <TextInput
              value={aadhaarNumber}
              onChangeText={onChangeAadhaarNumber}
              placeholder={t('enter_12_digit_aadhaar')}
              placeholderTextColor="#94A3B8"
              keyboardType="numeric"
              maxLength={12}
              editable={!isVacated}
              style={[styles.textInput, isVacated && { opacity: 0.75 }]}
            />

            {!isVacated && (
              <>
                <View style={{ flexDirection: 'row', gap: 10, marginBottom: 14 }}>
                  <TouchableOpacity
                    style={[styles.uploadPickerBtn, { flex: 1, marginBottom: 0, paddingHorizontal: 8 }]}
                    onPress={() => onPickPhoto('front')}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="cloud-upload-outline" size={18} color="#6D28D9" />
                    <Text style={[styles.uploadPickerText, { fontSize: 12.5 }]} numberOfLines={1}>
                      {aadhaarFrontUri ? t('change_front_btn') : t('upload_front_btn')}
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={[styles.uploadPickerBtn, { flex: 1, marginBottom: 0, paddingHorizontal: 8 }]}
                    onPress={() => onPickPhoto('back')}
                    activeOpacity={0.75}
                  >
                    <Ionicons name="cloud-upload-outline" size={18} color="#6D28D9" />
                    <Text style={[styles.uploadPickerText, { fontSize: 12.5 }]} numberOfLines={1}>
                      {aadhaarBackUri ? t('change_back_btn') : t('upload_back_btn')}
                    </Text>
                  </TouchableOpacity>
                </View>

                <TouchableOpacity
                  style={styles.primaryModalBtn}
                  onPress={onSave}
                  disabled={saving}
                  activeOpacity={0.8}
                >
                  {saving ? (
                    <ActivityIndicator size="small" color="#FFFFFF" />
                  ) : (
                    <>
                      <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                      <Text style={styles.primaryModalBtnText}>{t('save_aadhaar_details')}</Text>
                    </>
                  )}
                </TouchableOpacity>
              </>
            )}
          </ScrollView>
        </View>
      </View>

      {/* Full Screen Document Zoom Preview */}
      <Modal
        visible={Boolean(fullPreviewUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setFullPreviewUri(null)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(2, 6, 23, 0.94)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: 16,
          }}
        >
          <TouchableOpacity
            onPress={() => setFullPreviewUri(null)}
            style={{
              position: 'absolute',
              top: 46,
              right: 20,
              zIndex: 10,
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: 'rgba(255,255,255,0.18)',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="close" size={24} color="#FFFFFF" />
          </TouchableOpacity>
          {Boolean(fullPreviewUri) && (
            <Image
              source={{ uri: fullPreviewUri as string }}
              style={{ width: '100%', height: '78%' }}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </Modal>
  );
});
