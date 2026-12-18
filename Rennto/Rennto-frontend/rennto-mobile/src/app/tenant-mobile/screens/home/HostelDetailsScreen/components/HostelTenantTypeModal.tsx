import React from 'react';
import { View, Text, Modal, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles as s } from '../HostelBookNowModals.styles';
import { useLanguage } from '../../../../../../utils/LanguageContext';
import { localizeSharingText } from '../../../../../../utils/translations/domainLabels';

export interface HostelTenantTypeModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectNewTenant: () => void;
  onSelectExistingTenant: () => void;
  isFullyOccupied?: boolean;
  selectedSharing?: string;
}

export function HostelTenantTypeModal({
  visible,
  onClose,
  onSelectNewTenant,
  onSelectExistingTenant,
  isFullyOccupied = false,
  selectedSharing,
}: HostelTenantTypeModalProps) {
  const { t } = useLanguage();
  const sharingText = selectedSharing
    ? localizeSharingText(selectedSharing, t)
    : t('this_sharing_option');

  const handleNewTenantPress = () => {
    if (isFullyOccupied) {
      Alert.alert(
        t('fully_occupied_title'),
        t('all_beds_for_sharing_occupied', { sharing: sharingText })
      );
      return;
    }
    onSelectNewTenant();
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={s.centeredOverlay}>
        <View style={s.tenantTypeCard}>
          <Text style={s.tenantTypeTitle}>{t('select_tenant_type')}</Text>
          <Text style={s.tenantTypeSubtitle}>
            {t('choose_booking_or_existing')}
          </Text>

          {isFullyOccupied && (
            <View
              style={{
                backgroundColor: '#FEF2F2',
                borderColor: '#FCA5A5',
                borderWidth: 1,
                borderRadius: 8,
                padding: 10,
                marginBottom: 14,
                flexDirection: 'row',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Ionicons name="alert-circle" size={18} color="#DC2626" />
              <Text style={{ fontSize: 12, color: '#B91C1C', fontWeight: '700', flex: 1 }}>
                {t('all_beds_option_locked_msg', { sharing: sharingText })}
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[
              s.newTenantBtn,
              isFullyOccupied && { backgroundColor: '#9CA3AF', opacity: 0.65 },
            ]}
            activeOpacity={isFullyOccupied ? 1 : 0.85}
            onPress={handleNewTenantPress}
          >
            <Ionicons
              name={isFullyOccupied ? 'lock-closed' : 'person-add-outline'}
              size={18}
              color="#FFFFFF"
            />
            <Text style={s.newTenantBtnText}>
              {isFullyOccupied ? t('new_tenant_fully_occupied') : t('new_tenant')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={s.existingTenantBtn}
            activeOpacity={0.85}
            onPress={onSelectExistingTenant}
          >
            <View style={s.existingTenantHeaderRow}>
              <Ionicons name="business-outline" size={18} color="#7C3AED" />
              <Text style={s.existingTenantBtnText}>{t('existing_tenant')}</Text>
            </View>
            <Text style={s.existingTenantSubtext}>
              {t('already_living_here_claim_room')}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity style={s.cancelModalBtn} activeOpacity={0.7} onPress={onClose}>
            <Text style={s.cancelModalBtnText}>{t('cancel')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}
