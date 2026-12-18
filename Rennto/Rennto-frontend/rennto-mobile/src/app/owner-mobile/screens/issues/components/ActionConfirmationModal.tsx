import React from 'react';
import { View, Text, Modal, TouchableOpacity, StyleSheet, Dimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../../utils/LanguageContext';
import { localizeSharingText } from '../../../../../utils/translations/domainLabels';
import { TenantRequestItem } from '../../../../../context/TenantRequestsContext';
import { formatRentAmount } from './NewTenantJoiningCard';

interface ActionConfirmationModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  actionType: 'approve' | 'reject' | null;
  request: TenantRequestItem | null;
}

const { width } = Dimensions.get('window');

export const ActionConfirmationModal: React.FC<ActionConfirmationModalProps> = ({
  visible,
  onClose,
  onConfirm,
  actionType,
  request,
}) => {
  const { t } = useLanguage();
  if (!request || !actionType) return null;

  const isApprove = actionType === 'approve';
  const isVacate =
    request.type === 'Vacate Hostel' || (request.type as string) === 'Vacate';
  const isPaid =
    Boolean(request.paidAmount && Number(request.paidAmount) > 0) ||
    request.paymentStatus === 'Fully Paid' ||
    request.paymentStatus === 'Advance Paid';
  const paidAmt = request.paidAmount || request.monthlyRent || '';
  const localizedType =
    request.type === 'Vacate Hostel' || (request.type as string) === 'Vacate'
      ? t('vacate_hostel')
      : String(request.type) === 'Room Change' || String(request.type) === 'Hostel Change'
      ? t('room_change')
      : String(request.type) === 'Existing Tenant' || String(request.type) === 'Existing Resident'
      ? t('existing_tenant')
      : t('new_tenant_joining');

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalCard}>
          {/* Action Icon */}
          <View
            style={[
              styles.iconCircle,
              { backgroundColor: isApprove ? '#DCFCE7' : isPaid ? '#FEF2F2' : '#FEE2E2' },
            ]}
          >
            <Ionicons
              name={isApprove ? 'checkmark-circle' : isPaid ? 'cash-outline' : 'alert-circle'}
              size={36}
              color={isApprove ? '#16A34A' : '#DC2626'}
            />
          </View>

          {/* Title & Subtitle */}
          <Text style={styles.title}>
            {isApprove
              ? isVacate
                ? t('accept_vacate_request_q')
                : t('approve_request_q')
              : isPaid
              ? t('cancel_and_refund_q')
              : t('reject_request_q')}
          </Text>
          <Text style={styles.description}>
            {isApprove
              ? isVacate
                ? request.checkInDate
                  ? t('accept_vacate_for_date_desc', {
                      name: request.tenantName,
                      date: request.checkInDate,
                    })
                  : t('accept_vacate_desc', { name: request.tenantName })
                : t('confirm_approve_req_desc', {
                    name: request.tenantName,
                    type: localizedType,
                  })
              : isPaid
              ? t('cancel_refund_req_desc', {
                  name: request.tenantName,
                  amount: String(paidAmt),
                })
              : t('confirm_reject_req_desc', {
                  name: request.tenantName,
                  type: localizedType,
                })}
          </Text>

          {/* Paid Tenant Refund Notice Banner */}
          {!isApprove && isPaid && (
            <View style={styles.refundBanner}>
              <Ionicons name="warning" size={16} color="#DC2626" />
              <Text style={styles.refundBannerText}>
                {t('refund_initiated_banner_msg', { amount: String(paidAmt) })}
              </Text>
            </View>
          )}

          {/* Quick Summary Pill Box */}
          <View style={styles.summaryBox}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{t('tenant_label')}:</Text>
              <Text style={styles.summaryValue}>{request.tenantName}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{t('property')}:</Text>
              <Text style={styles.summaryValue}>{request.propertyName}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>{t('type_label')}:</Text>
              <Text
                style={[
                  styles.summaryValue,
                  { color: isApprove ? '#16A34A' : '#DC2626', fontWeight: '700' },
                ]}
              >
                {localizedType}
              </Text>
            </View>
            {request.monthlyRent ? (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{t('monthly_rent')}:</Text>
                <Text
                  style={[
                    styles.summaryValue,
                    { color: '#16A34A', fontWeight: '700' },
                  ]}
                >
                  {formatRentAmount(request.monthlyRent)}
                </Text>
              </View>
            ) : null}
            {request.sharing ? (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{t('preference_label')}:</Text>
                <Text style={styles.summaryValue}>
                  {localizeSharingText(request.sharing, t)}{' '}
                  {request.roomAcType
                    ? `(${request.roomAcType.toUpperCase() === 'AC' ? t('ac_label') : t('non_ac_label')})`
                    : ''}
                </Text>
              </View>
            ) : null}
            {request.checkInDate ? (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>{t('booking_summary_checkin')}:</Text>
                <Text style={styles.summaryValue}>{request.checkInDate}</Text>
              </View>
            ) : null}
          </View>

          {/* Action Buttons */}
          <View style={styles.btnRow}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={onClose}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.confirmBtn,
                { backgroundColor: isApprove ? '#16A34A' : '#DC2626' },
              ]}
              onPress={onConfirm}
              activeOpacity={0.8}
            >
              <Text style={styles.confirmBtnText}>
                {isApprove ? t('yes_approve') : isPaid ? t('yes_cancel_refund') : t('yes_reject')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: Math.min(width - 48, 380),
    padding: 22,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 8,
  },
  iconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: '#0F172A',
    marginBottom: 6,
    textAlign: 'center',
  },
  description: {
    fontSize: 13,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  summaryBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 20,
    gap: 6,
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '600',
  },
  refundBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: 8,
    padding: 8,
    width: '100%',
    marginBottom: 14,
  },
  refundBannerText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '600',
    color: '#DC2626',
    lineHeight: 15,
  },
  btnRow: {
    flexDirection: 'row',
    width: '100%',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#475569',
  },
  confirmBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  confirmBtnText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

