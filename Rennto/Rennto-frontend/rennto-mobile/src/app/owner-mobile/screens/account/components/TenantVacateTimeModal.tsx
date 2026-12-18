import React, { memo } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { EnrichedTenant } from '../hooks/aadhaarDownloadUtils';
import { styles } from '../OwnerTenantDetailsScreen.styles';

interface TenantVacateTimeModalProps {
  tenant: EnrichedTenant | null;
  vacatedDate: string;
  vacatedTime: string;
  saving: boolean;
  onChangeDate: (text: string) => void;
  onChangeTime: (text: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export const TenantVacateTimeModal = memo(function TenantVacateTimeModal({
  tenant,
  vacatedDate,
  vacatedTime,
  saving,
  onChangeDate,
  onChangeTime,
  onClose,
  onSave,
}: TenantVacateTimeModalProps) {
  const { t } = useLanguage();
  const isAlreadyVacated = Boolean(tenant?.isVacated || tenant?.status === 'Vacated');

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
                {t('vacated_date_time_label')}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeCircle} onPress={onClose}>
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <Text style={styles.inputLabel}>{t('vacated_date_label')}</Text>
          <TextInput
            value={vacatedDate}
            onChangeText={onChangeDate}
            placeholder={t('date_format_yyyy_mm_dd')}
            placeholderTextColor="#94A3B8"
            style={styles.textInput}
          />

          <Text style={styles.inputLabel}>{t('vacated_time_label')}</Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 10 }}>
            {['09:00 AM', '11:00 AM', '02:00 PM', '06:00 PM'].map((slot) => {
              const selected = vacatedTime.trim().toUpperCase() === slot;
              return (
                <TouchableOpacity
                  key={slot}
                  onPress={() => onChangeTime(slot)}
                  activeOpacity={0.8}
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 6,
                    borderRadius: 10,
                    backgroundColor: selected ? '#6C2BD9' : '#F1F5F9',
                    borderWidth: 1,
                    borderColor: selected ? '#6C2BD9' : '#E2E8F0',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: selected ? '#FFFFFF' : '#475569',
                    }}
                  >
                    {slot}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
          <TextInput
            value={vacatedTime}
            onChangeText={onChangeTime}
            placeholder={t('vacated_time_placeholder')}
            placeholderTextColor="#94A3B8"
            style={styles.textInput}
          />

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
                <Text style={styles.primaryModalBtnText}>
                  {isAlreadyVacated ? t('update_vacate_time_btn') : t('confirm_vacate_btn')}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
});
