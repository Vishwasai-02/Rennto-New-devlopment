import React from 'react';
import { View, Text, TouchableOpacity, Image, Modal } from 'react-native';
import { styles as s } from './TenantHomeScreen.styles';
import { PropertyItem } from '../types';
import { useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizePriceDisplay,
  localizePropertyCategory,
} from '../../../../../utils/translations/domainLabels';

export interface PropertyDetailsModalProps {
  visible: boolean;
  property: PropertyItem | null;
  onClose: () => void;
  onContact: (property: PropertyItem) => void;
}

export function PropertyDetailsModal({
  visible,
  property,
  onClose,
  onContact,
}: PropertyDetailsModalProps) {
  const { t } = useLanguage();
  if (!visible || !property) {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      onRequestClose={onClose}
    >
      <View style={s.modalOverlay}>
        <View style={[s.modalSheet, { maxHeight: '85%' }]}>
          <View style={{ position: 'relative' }}>
            <Image
              source={
                typeof property.image === 'string'
                  ? { uri: property.image }
                  : property.image || require('../../../../../../assets/images/step16.jpg')
              }
              style={s.detailsImage}
              resizeMode="cover"
            />
          </View>
          <View style={{ padding: 18 }}>
            <View style={s.propertyHeaderRow}>
              <Text
                style={s.propertyTitle}
                numberOfLines={2}
                ellipsizeMode="tail"
              >
                {property.title}
              </Text>
            </View>
            <Text style={s.propertyAddress}>{property.address}</Text>
            <Text style={[s.propertyPrice, { marginTop: 8 }]}>
              {localizePriceDisplay(property.price, t)}
            </Text>
            <Text style={s.detailsDescription}>
              {t('comfortable_stay_default_desc', {
                type: localizePropertyCategory(property.type, t).toLowerCase(),
              })}
            </Text>
            <TouchableOpacity
              style={s.modalApplyButton}
              onPress={() => onContact(property)}
            >
              <Text style={s.modalApplyText}>{t('contact_property')}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={s.detailsCloseButton} onPress={onClose}>
              <Text style={s.detailsCloseText}>{t('close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

