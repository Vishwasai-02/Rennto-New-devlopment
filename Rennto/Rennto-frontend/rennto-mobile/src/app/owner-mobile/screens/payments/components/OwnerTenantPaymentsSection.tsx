import React from 'react';
import { View, Text, Animated } from 'react-native';
import styles from '../OwnerPaymentsScreen.styles';
import { OwnerTenantPaymentCard } from './OwnerTenantPaymentCard';
import { OwnerReminderSection } from './OwnerReminderSection';

interface OwnerTenantPaymentsSectionProps {
  filteredTenants: any[];
  filterTab: 'all' | 'due' | 'paid';
  handleMarkAsCashPaid: (id: any) => void;
  handleFullCashPaid: (id: any) => void;
  setSelectedTenant: (tenant: any) => void;
  setShowMessageModal: (show: boolean) => void;
  setSelectedScreenshot: (uri: string | null) => void;
  setShowPendingModal: (show: boolean) => void;
  t: (key: string) => string;
}

export const OwnerTenantPaymentsSection: React.FC<OwnerTenantPaymentsSectionProps> = ({
  filteredTenants,
  filterTab,
  handleMarkAsCashPaid,
  handleFullCashPaid,
  setSelectedTenant,
  setShowMessageModal,
  setSelectedScreenshot,
  setShowPendingModal,
  t,
}) => {
  return (
    <>
      {/* List Title */}
      <View style={styles.listHeader}>
        <Animated.Text style={styles.listTitle}>
          {filterTab === 'all'
            ? (t('All tenants') || 'All Tenants')
            : filterTab === 'paid'
            ? (t('Collected payments') || 'Collected Payments')
            : (t('Pending payments') || 'Pending Payments')}
        </Animated.Text>
        <View style={styles.listCountBadge}>
          <Text style={styles.listCountText}>{filteredTenants.length}</Text>
        </View>
      </View>

      {/* Tenant Unified List */}
      <View style={styles.tenantList}>
        {filteredTenants.map((tenant, index) => (
          <OwnerTenantPaymentCard
            key={`${tenant.id}-${tenant.txn_ref || index}`}
            tenant={tenant}
            index={index}
            handleMarkAsCashPaid={handleMarkAsCashPaid}
            handleFullCashPaid={handleFullCashPaid}
            setSelectedTenant={setSelectedTenant}
            setShowMessageModal={setShowMessageModal}
            setSelectedScreenshot={setSelectedScreenshot}
            t={t}
          />
        ))}
      </View>

      {/* Reminder Section */}
      <OwnerReminderSection
        setShowPendingModal={setShowPendingModal}
        t={t}
      />
    </>
  );
};

export default OwnerTenantPaymentsSection;

