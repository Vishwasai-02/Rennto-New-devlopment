import React, { memo, useState, useMemo } from 'react';
import {
  View,
  Text,
  Modal,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { EnrichedTenant, TenantPaymentRecord } from '../hooks/aadhaarDownloadUtils';
import { styles } from '../OwnerTenantDetailsScreen.styles';
import {
  TenantPaymentReceiptModal,
  getPaymentMethodLabel,
  getPaymentStatusMeta,
  getPaymentTypeLabel,
  resolveReceiptImageUri,
} from './TenantPaymentReceiptModal';

interface TenantPaymentHistoryModalProps {
  tenant: EnrichedTenant | null;
  onClose: () => void;
}

type PaymentCategoryFilter = 'all' | 'rent' | 'deposit' | 'advance' | 'refund';

export const TenantPaymentHistoryModal = memo(function TenantPaymentHistoryModal({
  tenant,
  onClose,
}: TenantPaymentHistoryModalProps) {
  const { t } = useLanguage();
  const [filter, setFilter] = useState<PaymentCategoryFilter>('all');
  const [selectedReceipt, setSelectedReceipt] = useState<{
    item: TenantPaymentRecord;
    sequenceIndex: number;
  } | null>(null);

  const history: TenantPaymentRecord[] = useMemo(
    () => (Array.isArray(tenant?.paymentHistory) ? tenant.paymentHistory : []),
    [tenant]
  );

  const filteredHistory = useMemo(() => {
    if (filter === 'all') return history;
    return history.filter((item) => {
      const ptype = String(item.paymentType || '').toLowerCase();
      const ttype = String(item.transactionType || '').toLowerCase();
      if (filter === 'refund') return ttype === 'refund' || ptype.includes('refund');
      if (filter === 'deposit') return ptype.includes('deposit') || ptype.includes('security');
      if (filter === 'advance') return ptype.includes('advance');
      if (filter === 'rent') return ptype.includes('rent') || ptype.includes('full');
      return true;
    });
  }, [history, filter]);

  const totalPaid = Number(tenant?.totalPaid || 0);
  const depositPaid = Number(tenant?.securityDepositPaid || 0);
  const totalRefunded = Number(tenant?.totalRefunded || 0);
  const totalPaymentsCount = tenant?.paymentCount ?? history.length;
  const successfulPaymentsCount = useMemo(() => {
    if (typeof tenant?.successfulPaymentCount === 'number') {
      return tenant.successfulPaymentCount;
    }
    return history.filter((p) => {
      const tt = String(p.transactionType || '').toUpperCase();
      const pt = String(p.paymentType || '').toLowerCase();
      return tt !== 'REFUND' && !pt.includes('refund');
    }).length;
  }, [history, tenant?.successfulPaymentCount]);

  // Number chronologically from oldest (Payment #1) to newest (#N) across the entire stay
  const sequenceIndexById = useMemo(() => {
    const map: Record<string, number> = {};
    const ordered = [...history].sort((a, b) =>
      String(a.paidAtIso || a.date || '').localeCompare(String(b.paidAtIso || b.date || '')),
    );
    ordered.forEach((p, i) => {
      map[String(p.id || `${p.transactionId}-${i}`)] = i + 1;
    });
    return map;
  }, [history]);

  const filterChips: { key: PaymentCategoryFilter; label: string }[] = [
    { key: 'all', label: t('all') },
    { key: 'rent', label: t('rent') },
    { key: 'deposit', label: t('deposit') },
    { key: 'advance', label: t('advance_label') },
    { key: 'refund', label: t('refund_label') },
  ];

  return (
    <Modal
      visible={Boolean(tenant)}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalBackdrop}>
        <View style={[styles.modalSheet, { maxHeight: '90%' }]}>
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <View style={{ flex: 1, paddingRight: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                <Text style={styles.modalTitle} numberOfLines={1}>
                  {tenant?.name || t('tenant_details')}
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
              <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '600', marginTop: 2 }}>
                {t('tenant_payment_history_title')} •{' '}
                {t('total_payments_made_count', { count: successfulPaymentsCount })}
              </Text>
            </View>
            <TouchableOpacity style={styles.closeCircle} onPress={onClose}>
              <Ionicons name="close" size={20} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Financial Summary Row */}
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
            <View
              style={{
                flex: 1,
                backgroundColor: '#ECFDF5',
                borderRadius: 12,
                padding: 10,
                borderWidth: 1,
                borderColor: '#A7F3D0',
              }}
            >
              <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#047857' }}>
                {t('total_paid_label')}
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#065F46', marginTop: 2 }}>
                ₹{totalPaid.toLocaleString('en-IN')}
              </Text>
            </View>

            <View
              style={{
                flex: 1,
                backgroundColor: '#F5F3FF',
                borderRadius: 12,
                padding: 10,
                borderWidth: 1,
                borderColor: '#DDD6FE',
              }}
            >
              <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#6D28D9' }}>
                {t('security_deposit')}
              </Text>
              <Text style={{ fontSize: 16, fontWeight: '800', color: '#4C1D95', marginTop: 2 }}>
                ₹{(depositPaid || Number(tenant?.securityDeposit || 0)).toLocaleString('en-IN')}
              </Text>
            </View>

            {totalRefunded > 0 && (
              <View
                style={{
                  flex: 1,
                  backgroundColor: '#FFFBEB',
                  borderRadius: 12,
                  padding: 10,
                  borderWidth: 1,
                  borderColor: '#FDE68A',
                }}
              >
                <Text style={{ fontSize: 10.5, fontWeight: '700', color: '#B45309' }}>
                  {t('refunded_status')}
                </Text>
                <Text style={{ fontSize: 16, fontWeight: '800', color: '#92400E', marginTop: 2 }}>
                  ₹{totalRefunded.toLocaleString('en-IN')}
                </Text>
              </View>
            )}
          </View>

          {/* Filter Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, marginBottom: 12 }}
            contentContainerStyle={{ gap: 8 }}
          >
            {filterChips.map((chip) => {
              const active = filter === chip.key;
              return (
                <TouchableOpacity
                  key={chip.key}
                  onPress={() => setFilter(chip.key)}
                  activeOpacity={0.75}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 18,
                    backgroundColor: active ? '#6C2BD9' : '#F8FAFC',
                    borderWidth: 1,
                    borderColor: active ? '#6C2BD9' : '#E2E8F0',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '700',
                      color: active ? '#FFFFFF' : '#475569',
                    }}
                  >
                    {chip.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          <ScrollView showsVerticalScrollIndicator={false}>
            {filteredHistory.length === 0 ? (
              <View
                style={{
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingVertical: 36,
                  paddingHorizontal: 16,
                  backgroundColor: '#F8FAFC',
                  borderRadius: 14,
                  borderWidth: 1,
                  borderColor: '#E2E8F0',
                }}
              >
                <Ionicons name="receipt-outline" size={34} color="#94A3B8" />
                <Text
                  style={{
                    fontSize: 14.5,
                    fontWeight: '800',
                    color: '#1E293B',
                    marginTop: 10,
                    textAlign: 'center',
                  }}
                >
                  {t('no_tenant_payment_history')}
                </Text>
                <Text
                  style={{
                    fontSize: 12.5,
                    color: '#64748B',
                    marginTop: 4,
                    textAlign: 'center',
                  }}
                >
                  {t('no_tenant_payment_history_sub')}
                </Text>
              </View>
            ) : (
              filteredHistory.map((item, idx) => {
                const statusMeta = getPaymentStatusMeta(item, t);
                const dateLine =
                  item.paidAt || [item.date, item.time].filter(Boolean).join(', ') || t('not_available');
                return (
                  <View
                    key={item.id || `${item.transactionId}-${idx}`}
                    style={{
                      backgroundColor: '#F8FAFC',
                      borderRadius: 14,
                      padding: 14,
                      borderWidth: 1,
                      borderColor: '#E2E8F0',
                      marginBottom: 10,
                    }}
                  >
                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, flex: 1 }}>
                        <Ionicons name="wallet-outline" size={16} color="#6C2BD9" />
                        <Text style={{ fontSize: 14, fontWeight: '800', color: '#0F172A' }}>
                          {getPaymentTypeLabel(item, t)}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 16, fontWeight: '800', color: '#15803D' }}>
                        ₹{Number(item.amount || 0).toLocaleString('en-IN')}
                      </Text>
                    </View>

                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        marginBottom: 6,
                      }}
                    >
                      <Text style={{ fontSize: 12, color: '#64748B', fontWeight: '600' }}>
                        {getPaymentMethodLabel(item.paymentMethod, t)} • {item.transactionId}
                      </Text>
                      <View
                        style={{
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          borderRadius: 8,
                          backgroundColor: statusMeta.bg,
                        }}
                      >
                        <Text style={{ fontSize: 11, fontWeight: '700', color: statusMeta.color }}>
                          {statusMeta.label}
                        </Text>
                      </View>
                    </View>

                    <View
                      style={{
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ fontSize: 11.5, color: '#475569' }}>
                        {dateLine}
                      </Text>
                      <TouchableOpacity
                        onPress={() => {
                          const key = String(item.id || `${item.transactionId}-${idx}`);
                          const seq = sequenceIndexById[key] || history.length - idx || 1;
                          setSelectedReceipt({ item, sequenceIndex: seq });
                        }}
                        activeOpacity={0.75}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 4,
                          backgroundColor: '#F5F3FF',
                          borderColor: '#DDD6FE',
                          borderWidth: 1,
                          paddingHorizontal: 9,
                          paddingVertical: 4,
                          borderRadius: 999,
                        }}
                      >
                        <Ionicons
                          name={
                            resolveReceiptImageUri(item.paymentProofImage)
                              ? 'image-outline'
                              : 'receipt-outline'
                          }
                          size={13}
                          color="#6D28D9"
                        />
                        <Text style={{ fontSize: 11.5, fontWeight: '700', color: '#6D28D9' }}>
                          {t('view_receipt_label')}
                        </Text>
                      </TouchableOpacity>
                    </View>

                    {Boolean(item.notes) && (
                      <Text style={{ fontSize: 11.5, color: '#64748B', marginTop: 6 }}>
                        {item.notes}
                      </Text>
                    )}
                  </View>
                );
              })
            )}
          </ScrollView>
        </View>
      </View>

      {/* Full Payment Receipt & Stay Summary Modal */}
      <TenantPaymentReceiptModal
        visible={Boolean(selectedReceipt)}
        tenant={tenant}
        payment={selectedReceipt?.item || null}
        sequenceIndex={selectedReceipt?.sequenceIndex || 1}
        totalPaymentsCount={totalPaymentsCount}
        successfulPaymentsCount={successfulPaymentsCount}
        onClose={() => setSelectedReceipt(null)}
      />
    </Modal>
  );
});
