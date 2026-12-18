import React from 'react';
import { View, Text, TextInput, TouchableOpacity, ActivityIndicator } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import styles from '../TenantPaymentScreen.styles';

interface TenantPaymentCashTabProps {
  t: (key: string) => string;
  customAmount: string;
  setCustomAmount: (v: string) => void;
  cashDescription: string;
  setCashDescription: (v: string) => void;
  handleCashPayment: () => void;
  loading: boolean;
}

export const TenantPaymentCashTab: React.FC<TenantPaymentCashTabProps> = ({
  t,
  customAmount,
  setCustomAmount,
  cashDescription,
  setCashDescription,
  handleCashPayment,
  loading,
}) => {
  return (
    <View style={styles.cashContentPremium}>
      <View style={styles.cashHeaderPremium}>
        <View style={styles.cashIconCirclePremium}>
          <MaterialCommunityIcons name="cash-check" size={40} color="#22C55E" />
        </View>
        <View>
          <Text style={styles.cashTitlePremium}>
            {t('i_have_paid_cash') || 'I Have Paid Cash'}
          </Text>
          <Text style={styles.cashSubtitlePremium}>
            {t('report_to_owner') || 'Report your cash payment to the owner'}
          </Text>
        </View>
      </View>

      <View style={styles.cashInputWrapper}>
        <Text style={styles.inputLabelCompact}>{t('amount_paid') || 'Amount Paid'}</Text>
        <TextInput
          style={[
            styles.cashNoteInput,
            { marginBottom: 12, fontWeight: 'bold', minHeight: 45 },
          ]}
          placeholder={t('amount') || 'Amount'}
          placeholderTextColor="#94A3B8"
          value={customAmount}
          onChangeText={setCustomAmount}
          keyboardType="numeric"
        />
        <Text style={styles.inputLabelCompact}>{t('add_note') || 'Add Note'}</Text>
        <TextInput
          style={styles.cashNoteInput}
          placeholder={t('cash_note_placeholder') || 'e.g. Paid in person...'}
          placeholderTextColor="#94A3B8"
          value={cashDescription}
          onChangeText={setCashDescription}
          multiline
          numberOfLines={3}
        />
      </View>

      <TouchableOpacity
        style={styles.cashSendBtn}
        onPress={handleCashPayment}
        disabled={loading}
        activeOpacity={0.85}
      >
        <LinearGradient colors={['#22C55E', '#16A34A']} style={styles.cashSendGradient}>
          {loading ? (
            <ActivityIndicator color="#FFF" />
          ) : (
            <>
              <Ionicons name="send" size={18} color="#FFF" />
              <Text style={styles.cashSendBtnText}>
                {t('send_to_owner') || 'Send To Owner'}
              </Text>
            </>
          )}
        </LinearGradient>
      </TouchableOpacity>
    </View>
  );
};
