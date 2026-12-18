import React from 'react';
import { View, Text, TouchableOpacity, TextInput, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import styles from '../TenantPaymentScreen.styles';

interface TenantPaymentUpiTabProps {
  t: (key: string) => string;
  paymentData: any;
  customAmount: string;
  setCustomAmount: (v: string) => void;
  screenshotDescription: string;
  setScreenshotDescription: (v: string) => void;
  handleCashfreePay: () => void;
  handleVerifyCashfreeOrder: () => void;
  pendingOrderId: string;
  uploading: boolean;
}

export const TenantPaymentUpiTab: React.FC<TenantPaymentUpiTabProps> = ({
  t,
  customAmount,
  setCustomAmount,
  screenshotDescription,
  setScreenshotDescription,
  handleCashfreePay,
  handleVerifyCashfreeOrder,
  pendingOrderId,
  uploading,
}) => {
  return (
    <>
      <View style={styles.upiCopyRow}>
        <View style={styles.upiIdInfo}>
          <Text style={styles.upiIdLabelTab}>Payment Gateway</Text>
          <Text style={styles.upiIdValueTab}>Cashfree Secure Checkout</Text>
        </View>
        <View style={[styles.copyIconBtn, { backgroundColor: '#EEF2FF' }]}>
          <Ionicons name="shield-checkmark" size={20} color="#4F46E5" />
        </View>
      </View>

      <View style={styles.digitalInputWrapper}>
        <Text style={styles.inputLabelCompact}>{t('amount') || 'Payable Amount (INR)'}</Text>
        <TextInput
          style={[styles.digitalNoteInput, { marginBottom: 12, fontWeight: 'bold' }]}
          placeholder={t('amount') || 'Amount'}
          placeholderTextColor="#94A3B8"
          value={customAmount}
          onChangeText={setCustomAmount}
          keyboardType="numeric"
        />
        <Text style={styles.inputLabelCompact}>{t('note_optional') || 'Note (Optional)'}</Text>
        <TextInput
          style={styles.digitalNoteInput}
          placeholder={t('add_note') || 'Add a note...'}
          placeholderTextColor="#94A3B8"
          value={screenshotDescription}
          onChangeText={setScreenshotDescription}
        />
      </View>

      <TouchableOpacity
        style={[
          styles.sendBtn,
          { marginTop: 16, backgroundColor: '#4F46E5', opacity: uploading ? 0.7 : 1 },
        ]}
        onPress={handleCashfreePay}
        disabled={uploading}
        activeOpacity={0.85}
      >
        {uploading ? (
          <ActivityIndicator size="small" color="#FFF" />
        ) : (
          <>
            <Ionicons name="card-outline" size={20} color="#FFF" />
            <Text style={styles.sendBtnText}>
              {`Pay ₹${customAmount || '0'} via Cashfree`}
            </Text>
          </>
        )}
      </TouchableOpacity>

      {Boolean(pendingOrderId) && (
        <TouchableOpacity
          style={[
            styles.sendBtn,
            { marginTop: 12, backgroundColor: '#16A34A', opacity: uploading ? 0.7 : 1 },
          ]}
          onPress={handleVerifyCashfreeOrder}
          disabled={uploading}
          activeOpacity={0.85}
        >
          <Ionicons name="checkmark-done-circle-outline" size={20} color="#FFF" />
          <Text style={styles.sendBtnText}>
            Verify Cashfree Payment ({pendingOrderId})
          </Text>
        </TouchableOpacity>
      )}
    </>
  );
};

export default TenantPaymentUpiTab;
