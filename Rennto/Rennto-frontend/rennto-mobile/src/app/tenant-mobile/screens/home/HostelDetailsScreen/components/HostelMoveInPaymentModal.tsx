import React, { useState } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { styles } from './HostelMoveInPaymentModal.styles';
import { useLanguage } from '../../../../../../utils/LanguageContext';
import { localizeSharingText } from '../../../../../../utils/translations/domainLabels';

export interface HostelMoveInPaymentModalProps {
  visible: boolean;
  onClose: () => void;
  propertyTitle: string;
  monthlyPrice: number;
  selectedSharing?: string;
  isAcSelected?: boolean;
  requestId?: string;
  ownerName?: string;
  ownerPhone?: string;
  onProceedToPayment: (options: {
    paymentType: 'Advance' | 'Full';
    amount: number;
    monthlyRent: number;
  }) => void;
}

export const HostelMoveInPaymentModal: React.FC<HostelMoveInPaymentModalProps> = ({
  visible,
  onClose,
  propertyTitle,
  monthlyPrice,
  selectedSharing = '1 Sharing',
  isAcSelected = false,
  requestId: _requestId = '',
  ownerName: _ownerName = 'Property Owner',
  ownerPhone: _ownerPhone = '',
  onProceedToPayment,
}) => {
  const { t } = useLanguage();
  const [selectedType, setSelectedType] = useState<'Advance' | 'Full'>('Advance');
  const advanceAmount = Math.min(2000, monthlyPrice);
  const fullAmount = monthlyPrice;

  const currentSelectedAmount = selectedType === 'Advance' ? advanceAmount : fullAmount;

  const handleProceed = () => {
    onClose();
    onProceedToPayment({
      paymentType: selectedType,
      amount: currentSelectedAmount,
      monthlyRent: monthlyPrice,
    });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={styles.sheetContainer}>
              {/* Header */}
              <View style={styles.header}>
                <View style={styles.headerLeft}>
                  <View style={styles.badge}>
                    <Ionicons name="checkmark-circle" size={14} color="#16A34A" />
                    <Text style={styles.badgeText}>{t('id_proof_verified_label')}</Text>
                  </View>
                  <Text style={styles.title}>{t('ready_to_move_in_title')} 🏠</Text>
                  <Text style={styles.subtitle} numberOfLines={1}>
                    {propertyTitle}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.closeBtn}
                  onPress={onClose}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.body}>
                <Text style={styles.sectionHeader}>{t('choose_move_in_payment_option')}</Text>

                {/* Option 1: Advance Payment */}
                <TouchableOpacity
                  style={[
                    styles.optionCard,
                    selectedType === 'Advance' && styles.optionCardSelected,
                  ]}
                  activeOpacity={0.85}
                  onPress={() => setSelectedType('Advance')}
                >
                  <View style={styles.optionHeader}>
                    <View style={styles.radioRow}>
                      <View
                        style={[
                          styles.radioCircle,
                          selectedType === 'Advance' && styles.radioCircleActive,
                        ]}
                      >
                        {selectedType === 'Advance' && <View style={styles.radioDot} />}
                      </View>
                      <View style={{ marginLeft: 10, flex: 1 }}>
                        <View style={styles.tagRow}>
                          <Text style={styles.optionTitle}>⚡ {t('advance_token_payment')}</Text>
                          <View style={styles.recommendedTag}>
                            <Text style={styles.recommendedText}>{t('badge_popular')}</Text>
                          </View>
                        </View>
                        <Text style={styles.optionDesc}>
                          {t('advance_token_desc', { balance: (monthlyPrice - advanceAmount).toLocaleString('en-IN') })}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.amountCol}>
                      <Text style={styles.optionAmount}>
                        ₹{advanceAmount.toLocaleString('en-IN')}
                      </Text>
                      <Text style={styles.amountSub}>{t('token_label')}</Text>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Option 2: Full Payment */}
                <TouchableOpacity
                  style={[
                    styles.optionCard,
                    selectedType === 'Full' && styles.optionCardSelected,
                  ]}
                  activeOpacity={0.85}
                  onPress={() => setSelectedType('Full')}
                >
                  <View style={styles.optionHeader}>
                    <View style={styles.radioRow}>
                      <View
                        style={[
                          styles.radioCircle,
                          selectedType === 'Full' && styles.radioCircleActive,
                        ]}
                      >
                        {selectedType === 'Full' && <View style={styles.radioDot} />}
                      </View>
                      <View style={{ marginLeft: 10, flex: 1 }}>
                        <Text style={styles.optionTitle}>🏢 {t('full_first_month_rent')}</Text>
                        <Text style={styles.optionDesc}>
                          {t('full_first_month_rent_desc')}
                        </Text>
                      </View>
                    </View>
                    <View style={styles.amountCol}>
                      <Text style={styles.optionAmount}>
                        ₹{fullAmount.toLocaleString('en-IN')}
                      </Text>
                      <Text style={styles.amountSub}>{t('full_rent_label')}</Text>
                    </View>
                  </View>
                </TouchableOpacity>

                {/* Booking summary box */}
                <View style={styles.summaryBox}>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{t('room_selection_label')}</Text>
                    <Text style={styles.summaryValue}>
                      {localizeSharingText(selectedSharing, t)} ({isAcSelected ? t('ac_label') : t('non_ac_label')})
                    </Text>
                  </View>
                  <View style={styles.summaryRow}>
                    <Text style={styles.summaryLabel}>{t('amount_to_pay_now')}</Text>
                    <Text style={styles.summaryValueBold}>
                      ₹{currentSelectedAmount.toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>

                {/* Security info */}
                <View style={styles.securityNote}>
                  <Ionicons name="shield-checkmark" size={15} color="#16A34A" />
                  <Text style={styles.securityText}>
                    {t('supports_upi_cash_note')}
                  </Text>
                </View>
              </ScrollView>

              {/* Action Button */}
              <View style={styles.footer}>
                <TouchableOpacity
                  style={styles.proceedButton}
                  activeOpacity={0.85}
                  onPress={handleProceed}
                >
                  <Text style={styles.proceedButtonText}>
                    {t('proceed_to_pay_amount', { amount: currentSelectedAmount.toLocaleString('en-IN') })}
                  </Text>
                  <Ionicons name="arrow-forward" size={18} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default HostelMoveInPaymentModal;
