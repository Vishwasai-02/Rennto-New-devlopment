import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import styles, { COLORS } from '../OwnerPaymentsScreen.styles';
import { getStatusStyle } from '../OwnerPayments.constants';

interface OwnerTenantPaymentCardProps {
  tenant: any;
  index: number;
  handleMarkAsCashPaid: (tenant: any) => void;
  handleFullCashPaid: (tenant: any) => void;
  setSelectedTenant: (tenant: any) => void;
  setShowMessageModal: (show: boolean) => void;
  setSelectedScreenshot: (uri: string | null) => void;
  t: (key: string) => string;
}

export const OwnerTenantPaymentCard: React.FC<OwnerTenantPaymentCardProps> = ({
  tenant,
  index,
  handleMarkAsCashPaid,
  handleFullCashPaid,
  setSelectedTenant,
  setShowMessageModal,
  setSelectedScreenshot,
  t,
}) => {
  const statusStyle = getStatusStyle(tenant.status);
  const pendingAmount = Math.max(0, (tenant.total_rent || 0) - (tenant.total_paid_so_far || 0));

  return (
    <View key={`${tenant.id}-${tenant.txn_ref || index}`} style={styles.unifiedCard}>
      <View style={styles.unifiedCardHeader}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View style={styles.tenantAvatarUnified}>
            <Text style={styles.tenantInitialUnified}>{(tenant.name || 'U').charAt(0)}</Text>
          </View>
          <View style={styles.unifiedCardTitleBox}>
            <Text style={styles.unifiedTenantName}>{tenant.name}</Text>
            <Text style={styles.unifiedTenantRoom}>{tenant.room || 'N/A'}</Text>
          </View>
        </View>
        <View style={[styles.statusBadgeUnified, { backgroundColor: statusStyle.bg }]}>
          <Ionicons name={statusStyle.icon} size={12} color={statusStyle.color} />
          <Text style={[styles.statusTextUnified, { color: statusStyle.color }]}>
            {t(statusStyle.label.toLowerCase()) || statusStyle.label}
          </Text>
        </View>
      </View>

      <View style={styles.unifiedCardBody}>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
          <View style={styles.infoBoxUnified}>
            <Text style={styles.infoLabelUnified}>{t('Floor') || 'Floor'}</Text>
            <Text style={styles.infoValueUnified}>{tenant?.floor_number ?? 'N/A'}</Text>
          </View>
          <View style={styles.infoBoxUnified}>
            <Text style={styles.infoLabelUnified}>{t('Room') || 'Room'}</Text>
            <Text style={styles.infoValueUnified}>{tenant?.room_number ?? 'N/A'}</Text>
          </View>
          {tenant?.bed_number !== null && tenant?.bed_number !== undefined && (
            <View style={styles.infoBoxUnified}>
              <Text style={styles.infoLabelUnified}>{t('Bed') || 'Bed'}</Text>
              <Text style={styles.infoValueUnified}>{tenant.bed_number}</Text>
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', justifyContent: 'space-between', backgroundColor: '#F8FAFC', borderRadius: 8, padding: 8 }}>
          <View style={styles.infoBoxUnified}>
            <Text style={styles.infoLabelUnified}>{t('Due Date') || 'Due Date'}</Text>
            <Text style={styles.infoValueUnified}>{tenant.dueDate}</Text>
          </View>
          <View style={styles.infoBoxUnified}>
            <Text style={styles.infoLabelUnified}>
              {tenant.status === 'paid' ? t('Paid Amount') || 'Paid Amount' : t('Pending Amount') || 'Pending Amount'}
            </Text>
            <Text style={[styles.infoValueUnified, { color: tenant.status === 'paid' ? COLORS.successGreen : COLORS.dangerRed }]}>
              ₹{(tenant.status === 'paid' ? tenant.total_paid_so_far || tenant.amount || 0 : pendingAmount).toLocaleString()}
            </Text>
          </View>
        </View>
      </View>

      {(() => {
        switch (tenant.status) {
          case 'due':
            return (
              <View style={styles.unifiedActionRow}>
                <TouchableOpacity style={styles.actionBtnUnifiedMark} onPress={() => handleMarkAsCashPaid(tenant)}>
                  <Text style={styles.actionBtnTextUnified}>{t('Mark cash') || 'Mark Cash'}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtnUnifiedFull} onPress={() => handleFullCashPaid(tenant)}>
                  <Text style={styles.actionBtnTextUnifiedLight}>{t('Full paid') || 'Full Paid'}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.actionBtnUnifiedMsg}
                  onPress={() => {
                    setSelectedTenant(tenant);
                    setShowMessageModal(true);
                  }}
                >
                  <Ionicons name="chatbubble-ellipses" size={16} color={COLORS.primaryBlue} />
                </TouchableOpacity>
              </View>
            );
          default:
            return tenant.payment_screenshot ? (
              <View style={styles.unifiedActionRowSingle}>
                <TouchableOpacity style={styles.viewScreenshotBtnUnified} onPress={() => setSelectedScreenshot(tenant.payment_screenshot)}>
                  <Ionicons name="image-outline" size={14} color={COLORS.primaryBlue} />
                  <Text style={styles.viewScreenshotTextUnified}>{t('View proof') || 'View Proof'}</Text>
                </TouchableOpacity>
              </View>
            ) : null;
        }
      })()}
    </View>
  );
};

export default OwnerTenantPaymentCard;
