import React, { memo, useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { BACKEND_URL } from '../../../../../config/app.config';
import { EnrichedTenant, TenantPaymentRecord } from '../hooks/aadhaarDownloadUtils';
import { styles } from '../OwnerTenantDetailsScreen.styles';

export const resolveReceiptImageUri = (uri?: string): string | null => {
  if (!uri || typeof uri !== 'string') return null;
  const trimmed = uri.trim();
  if (!trimmed) return null;
  if (
    trimmed.startsWith('data:image') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('file://') ||
    trimmed.startsWith('content://')
  ) {
    return trimmed;
  }
  if (trimmed.startsWith('/')) {
    return `${BACKEND_URL}${trimmed}`;
  }
  if (trimmed.startsWith('media/')) {
    return `${BACKEND_URL}/${trimmed}`;
  }
  if (trimmed.length > 64 && !trimmed.includes(' ')) {
    return `data:image/jpeg;base64,${trimmed}`;
  }
  return null;
};

export const getPaymentTypeLabel = (
  item: TenantPaymentRecord,
  t: (k: string) => string,
): string => {
  const ptype = String(item.paymentType || '').toLowerCase();
  const ttype = String(item.transactionType || '').toUpperCase();
  if (ttype === 'REFUND' || ptype.includes('refund')) return t('refund_label');
  if (ptype.includes('deposit') || ptype.includes('security')) return t('security_deposit');
  if (ptype.includes('advance')) return t('advance_token');
  if (ptype.includes('full')) return t('full_payment_label');
  return t('monthly_rent');
};

export const getPaymentMethodLabel = (
  method: string | undefined,
  t: (k: string) => string,
): string => {
  const m = String(method || '').toLowerCase();
  if (m.includes('cash')) return t('cash');
  if (m.includes('bank') || m.includes('net')) return t('net_banking');
  if (m.includes('card')) return t('card_payment');
  return t('upi');
};

export const getPaymentStatusMeta = (
  item: TenantPaymentRecord,
  t: (k: string) => string,
) => {
  const st = String(item.status || '').toUpperCase();
  const tt = String(item.transactionType || '').toUpperCase();
  if (tt === 'REFUND' || st.includes('REFUND')) {
    return { label: t('refunded_status'), bg: '#FEF3C7', color: '#B45309', isRefund: true };
  }
  if (st.includes('PENDING')) {
    return { label: t('pending'), bg: '#FEF3C7', color: '#B45309', isRefund: false };
  }
  if (st.includes('FAIL') || st.includes('REJECT')) {
    return { label: t('rejected'), bg: '#FEE2E2', color: '#DC2626', isRefund: false };
  }
  return { label: t('paid'), bg: '#DCFCE7', color: '#15803D', isRefund: false };
};

interface TenantPaymentReceiptModalProps {
  visible: boolean;
  tenant: EnrichedTenant | null;
  payment: TenantPaymentRecord | null;
  sequenceIndex: number;
  totalPaymentsCount: number;
  successfulPaymentsCount: number;
  onClose: () => void;
}

export const TenantPaymentReceiptModal = memo(function TenantPaymentReceiptModal({
  visible,
  tenant,
  payment,
  sequenceIndex,
  totalPaymentsCount,
  successfulPaymentsCount,
  onClose,
}: TenantPaymentReceiptModalProps) {
  const { t } = useLanguage();
  const [zoomVisible, setZoomVisible] = useState(false);
  const [imgError, setImgError] = useState(false);

  const proofUri = resolveReceiptImageUri(payment?.paymentProofImage);

  useEffect(() => {
    setImgError(false);
    setZoomVisible(false);
  }, [payment?.id, proofUri]);

  if (!visible || !payment) return null;

  const statusMeta = getPaymentStatusMeta(payment, t);
  const typeLabel = getPaymentTypeLabel(payment, t);
  const methodLabel = getPaymentMethodLabel(payment.paymentMethod, t);
  const receiptId =
    payment.receiptNumber || `REC-${payment.transactionId || payment.id}`;
  const paidWhen =
    payment.paidAt ||
    [payment.date, payment.time].filter(Boolean).join(', ') ||
    t('recent_label');
  const propertyLabel =
    payment.propertyName || tenant?.propertyName || t('not_available');
  const totalPaidDuringStay = Number(tenant?.totalPaid || 0);
  const depositPaid = Number(tenant?.securityDepositPaid || 0);
  const totalCountDisplay = Math.max(totalPaymentsCount, 1);
  const sequenceDisplay = Math.min(Math.max(sequenceIndex, 1), totalCountDisplay);
  const stayCountDisplay = Math.max(successfulPaymentsCount, statusMeta.isRefund ? 0 : 1);

  const receiptRows: { label: string; value: string }[] = [
    { label: t('receipt_id_label'), value: receiptId },
    {
      label: t('transaction_id_label'),
      value: payment.transactionId || t('not_available'),
    },
    {
      label: t('tenant_name_label').replace(/:$/, ''),
      value: tenant?.name || t('not_available'),
    },
    { label: t('property'), value: propertyLabel },
    ...(tenant
      ? [
          {
            label: `${t('room')} / ${t('bed')}`,
            value: `${tenant.floorLabel || ''}${tenant.floorLabel ? ' • ' : ''}${t('room')} ${tenant.roomLabel || tenant.roomno} • ${t('bed')} ${tenant.bed}`,
          },
        ]
      : []),
    { label: t('payment_category_label'), value: typeLabel },
    { label: t('payment_mode_label'), value: methodLabel },
    { label: t('payment_date_label'), value: paidWhen },
    ...(tenant?.isVacated && (tenant.vacatedDate || tenant.vacatedTime)
      ? [
          {
            label: t('vacated_date_time_label'),
            value: [tenant.vacatedDate, tenant.vacatedTime]
              .filter(Boolean)
              .join(', '),
          },
        ]
      : []),
    ...(payment.notes ? [{ label: t('notes_label'), value: payment.notes }] : []),
  ];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <View style={[styles.modalSheet, { maxHeight: '90%' }]}>
          <View style={styles.modalHandle} />
          {/* Header */}
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {t('payment_receipt_title')}
                </Text>
                {tenant?.isVacated && (
                  <View
                    style={{
                      backgroundColor: '#E2E8F0',
                      paddingHorizontal: 8,
                      paddingVertical: 2,
                      borderRadius: 999,
                    }}
                  >
                    <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#475569' }}>
                      {t('vacated_label')}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '600', marginTop: 2 }} numberOfLines={1}>
                {tenant?.name || ''} • {propertyLabel}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeCircle}>
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            {/* Top Status & Amount Hero */}
            <View
              style={{
                backgroundColor: '#F8FAFC',
                borderRadius: 16,
                borderWidth: 1,
                borderColor: '#E2E8F0',
                padding: 16,
                alignItems: 'center',
                marginBottom: 12,
              }}
            >
              <Ionicons
                name={statusMeta.isRefund ? 'return-up-back' : 'checkmark-circle'}
                size={36}
                color={statusMeta.isRefund ? '#D97706' : '#16A34A'}
              />
              <Text
                style={{
                  fontSize: 24,
                  fontWeight: '800',
                  color: '#0F172A',
                  marginTop: 6,
                }}
              >
                ₹{Number(payment.amount || 0).toLocaleString('en-IN')}
              </Text>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  marginTop: 8,
                  flexWrap: 'wrap',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    backgroundColor: statusMeta.bg,
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: statusMeta.color }}>
                    {statusMeta.label}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: '#EDE9FE',
                    paddingHorizontal: 10,
                    paddingVertical: 4,
                    borderRadius: 999,
                  }}
                >
                  <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#6D28D9' }}>
                    {typeLabel}
                  </Text>
                </View>
              </View>
              <Text style={{ fontSize: 12, color: '#64748B', marginTop: 8, textAlign: 'center' }}>
                {statusMeta.isRefund ? t('refunded_status') : t('payment_confirmed_label')}
              </Text>
            </View>

            {/* Stay Payment Count & Hostel Summary */}
            <View
              style={{
                backgroundColor: '#F5F3FF',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: '#DDD6FE',
                padding: 14,
                marginBottom: 12,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <Ionicons name="stats-chart-outline" size={16} color="#6D28D9" />
                <Text style={{ fontSize: 13, fontWeight: '800', color: '#5B21B6' }}>
                  {t('stay_payments_summary_title')}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 4,
                }}
              >
                <Text style={{ fontSize: 12, color: '#6B21A8', fontWeight: '600' }}>
                  {t('payments_paid_during_stay_label')}
                </Text>
                <Text style={{ fontSize: 13, color: '#4C1D95', fontWeight: '800' }}>
                  {t('total_payments_made_count', { count: stayCountDisplay })}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 4,
                }}
              >
                <Text style={{ fontSize: 12, color: '#6B21A8', fontWeight: '600' }}>
                  {t('payment_receipt_title')}
                </Text>
                <Text style={{ fontSize: 12.5, color: '#4C1D95', fontWeight: '700' }}>
                  {t('payment_sequence_value', {
                    current: sequenceDisplay,
                    total: totalCountDisplay,
                  })}
                </Text>
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingVertical: 4,
                }}
              >
                <Text style={{ fontSize: 12, color: '#6B21A8', fontWeight: '600' }}>
                  {t('total_paid_label')}
                </Text>
                <Text style={{ fontSize: 13, color: '#15803D', fontWeight: '800' }}>
                  ₹{totalPaidDuringStay.toLocaleString('en-IN')}
                </Text>
              </View>

              {depositPaid > 0 && (
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingVertical: 4,
                  }}
                >
                  <Text style={{ fontSize: 12, color: '#6B21A8', fontWeight: '600' }}>
                    {t('security_deposit')}
                  </Text>
                  <Text style={{ fontSize: 12.5, color: '#1D4ED8', fontWeight: '700' }}>
                    ₹{depositPaid.toLocaleString('en-IN')}
                  </Text>
                </View>
              )}
            </View>

            {/* Detailed Receipt Breakdown */}
            <View
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: 14,
                borderWidth: 1,
                borderColor: '#E2E8F0',
                paddingHorizontal: 14,
                paddingVertical: 8,
                marginBottom: 12,
              }}
            >
              {receiptRows.map((row, index) => (
                <View
                  key={`${row.label}-${index}`}
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    paddingVertical: 9,
                    borderBottomWidth: index === receiptRows.length - 1 ? 0 : 1,
                    borderBottomColor: '#F1F5F9',
                    gap: 12,
                  }}
                >
                  <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '600', flex: 0.9 }}>
                    {row.label}
                  </Text>
                  <Text
                    style={{
                      fontSize: 12.5,
                      color: '#0F172A',
                      fontWeight: '700',
                      flex: 1.2,
                      textAlign: 'right',
                    }}
                  >
                    {row.value}
                  </Text>
                </View>
              ))}
            </View>

            {/* Uploaded Screenshot / Proof Section */}
            {proofUri && !imgError ? (
              <View
                style={{
                  backgroundColor: '#F8FAFC',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                  padding: 12,
                  marginBottom: 8,
                }}
              >
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: 8,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                    <Ionicons name="image-outline" size={16} color="#6D28D9" />
                    <Text style={{ fontSize: 12.5, fontWeight: '700', color: '#334155' }}>
                      {t('uploaded_payment_proof')}
                    </Text>
                  </View>
                  <Text style={{ fontSize: 11, color: '#64748B' }}>
                    {t('tap_image_zoom_hint')}
                  </Text>
                </View>
                <TouchableOpacity activeOpacity={0.85} onPress={() => setZoomVisible(true)}>
                  <Image
                    source={{ uri: proofUri }}
                    style={{
                      width: '100%',
                      height: 210,
                      borderRadius: 10,
                      backgroundColor: '#E2E8F0',
                    }}
                    resizeMode="contain"
                    onError={() => setImgError(true)}
                  />
                </TouchableOpacity>
              </View>
            ) : (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  backgroundColor: '#F1F5F9',
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 8,
                }}
              >
                <Ionicons name="receipt-outline" size={18} color="#64748B" />
                <Text style={{ fontSize: 12, color: '#475569', flex: 1 }}>
                  {t('digital_receipt_note')}
                </Text>
              </View>
            )}
          </ScrollView>
        </View>
      </View>

      {/* Full-Screen Proof Image Zoom */}
      <Modal
        visible={zoomVisible && Boolean(proofUri)}
        transparent
        animationType="fade"
        onRequestClose={() => setZoomVisible(false)}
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
            onPress={() => setZoomVisible(false)}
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
          {Boolean(proofUri) && (
            <Image
              source={{ uri: proofUri as string }}
              style={{ width: '100%', height: '80%' }}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>
    </Modal>
  );
});
