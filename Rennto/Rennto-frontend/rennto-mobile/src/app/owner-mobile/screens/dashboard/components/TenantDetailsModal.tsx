import React from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  TouchableWithoutFeedback,
  Linking,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { translateText, useLanguage } from '../../../../../utils/LanguageContext';
import {
  localizeBedText,
  localizeFloorText,
  localizeRoomText,
} from '../../../../../utils/translations/domainLabels';
import { Tenant, Floor } from '../domain/building.types';
import { BUILDING_COLORS, getAvatarColor } from '../domain/building.constants';
import { styles } from './TenantDetailsModal.styles';

interface TenantDetailsModalProps {
  visible: boolean;
  tenant: (Tenant & { floorLabel?: string; roomLabel?: string }) | null;
  floor?: Floor;
  onClose: () => void;
}

export const formatPaymentDueDate = (
  tenant: (Tenant & { floorLabel?: string; roomLabel?: string }) | null
): string => {
  if (!tenant) return translateText('not_available');
  if (tenant.dueDate) return tenant.dueDate;
  if ((tenant as any).due_date) return (tenant as any).due_date;
  if ((tenant as any).paymentDueDate) return (tenant as any).paymentDueDate;

  // Derive recurring due date from checkIn if available (DD/MM/YYYY or YYYY-MM-DD)
  if (tenant.checkIn) {
    try {
      const isSlash = tenant.checkIn.includes('/');
      const parts = isSlash ? tenant.checkIn.split('/') : tenant.checkIn.split('-');
      const day = isSlash ? parseInt(parts[0], 10) : parseInt(parts[2], 10);

      if (!isNaN(day) && day >= 1 && day <= 31) {
        const now = new Date();
        let month = now.getMonth();
        let year = now.getFullYear();
        if (now.getDate() > day) {
          month += 1;
          if (month > 11) {
            month = 0;
            year += 1;
          }
        }
        const dueObj = new Date(year, month, day);
        return dueObj.toLocaleDateString('en-IN', {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
        });
      }
    } catch {
      // fallback
    }
  }

  // Standard rental due cycle fallback: 5th of current/next month
  const now = new Date();
  const day = 5;
  let month = now.getMonth();
  let year = now.getFullYear();
  if (now.getDate() > day) {
    month += 1;
    if (month > 11) {
      month = 0;
      year += 1;
    }
  }
  const defaultDueDate = new Date(year, month, day);
  return defaultDueDate.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const TenantDetailsModal: React.FC<TenantDetailsModalProps> = ({
  visible,
  tenant,
  floor,
  onClose,
}) => {
  const { t } = useLanguage();
  if (!tenant) return null;

  const avatarBg = getAvatarColor(tenant.name);
  const isBlocked =
    tenant.status === 'Blocked' || Boolean(tenant.isBlocked);
  const floorName = localizeFloorText(
    tenant.floorLabel ||
      (floor ? floor.label : tenant.floor ? `Floor ${tenant.floor}` : 'Floor 1'),
    t
  );
  const roomName = localizeRoomText(
    tenant.roomLabel
      ? `Room ${tenant.roomLabel}`
      : tenant.roomno
      ? `Room ${tenant.roomno}`
      : 'N/A',
    t
  );
  const dueDateDisplay = formatPaymentDueDate(tenant);

  const handleCall = () => {
    if (tenant.phone) {
      Linking.openURL(`tel:${tenant.phone}`).catch(() => {});
    }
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
            <View style={styles.modalCard}>
              {/* TOP HEADER: AVATAR, NAME, STATUS, CLOSE */}
              <View style={styles.headerRow}>
                <View style={styles.headerLeft}>
                  <View
                    style={[
                      styles.avatar,
                      { backgroundColor: isBlocked ? '#DC2626' : avatarBg },
                    ]}
                  >
                    <Text style={styles.avatarText}>
                      {(tenant.name || 'T').charAt(0).toUpperCase()}
                    </Text>
                  </View>
                  <View style={styles.nameBlock}>
                    <Text style={styles.tenantName} numberOfLines={1}>
                      {tenant.name}
                    </Text>
                    <View style={styles.statusBadgeRow}>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor: isBlocked
                              ? '#FEE2E2'
                              : '#DCFCE7',
                          },
                        ]}
                      >
                        <View
                          style={[
                            styles.statusDot,
                            {
                              backgroundColor: isBlocked
                                ? '#DC2626'
                                : '#16A34A',
                            },
                          ]}
                        />
                        <Text
                          style={[
                            styles.statusText,
                            {
                              color: isBlocked ? '#DC2626' : '#16A34A',
                            },
                          ]}
                        >
                          {isBlocked ? t('blocked_status') : t('active_tenant_status')}
                        </Text>
                      </View>
                    </View>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={onClose}
                  style={styles.closeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  activeOpacity={0.7}
                >
                  <Ionicons name="close" size={20} color="#64748B" />
                </TouchableOpacity>
              </View>

              {/* DETAILS CARD */}
              <View style={styles.infoCard}>
                {/* 1. FLOOR */}
                <View style={styles.infoRow}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons
                      name="layers-outline"
                      size={18}
                      color="#6C2BD9"
                    />
                  </View>
                  <View style={styles.infoTextCol}>
                    <Text style={styles.infoLabel}>{t('floor')}</Text>
                    <Text style={styles.infoValue}>{floorName}</Text>
                  </View>
                </View>

                <View style={styles.rowDivider} />

                {/* 2. ROOM */}
                <View style={styles.infoRow}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons
                      name="bed-outline"
                      size={18}
                      color="#6C2BD9"
                    />
                  </View>
                  <View style={styles.infoTextCol}>
                    <Text style={styles.infoLabel}>{t('room_and_bed')}</Text>
                    <Text style={styles.infoValue}>
                      {roomName}
                      {tenant.bed ? ` • ${localizeBedText(String(tenant.bed), t)}` : ''}
                    </Text>
                  </View>
                </View>

                <View style={styles.rowDivider} />

                {/* 3. MOBILE NUMBER */}
                <View style={styles.infoRow}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons
                      name="call-outline"
                      size={18}
                      color="#16A34A"
                    />
                  </View>
                  <View style={styles.infoTextCol}>
                    <Text style={styles.infoLabel}>{t('mobile_number')}</Text>
                    <Text style={styles.infoValue}>{tenant.phone || t('not_available')}</Text>
                  </View>
                </View>

                <View style={styles.rowDivider} />

                {/* 4. DUE DATE OF THE PAYMENT */}
                <View style={styles.infoRow}>
                  <View style={styles.infoIconWrap}>
                    <Ionicons
                      name="calendar-outline"
                      size={18}
                      color="#D97706"
                    />
                  </View>
                  <View style={styles.infoTextCol}>
                    <Text style={styles.infoLabel}>{t('payment_due_date_label')}</Text>
                    <Text
                      style={[
                        styles.infoValue,
                        { color: '#D97706', fontWeight: '800' },
                      ]}
                    >
                      {dueDateDisplay}
                    </Text>
                  </View>
                </View>

                {Boolean(tenant.rent) && (
                  <>
                    <View style={styles.rowDivider} />
                    {/* 5. RENT AMOUNT */}
                    <View style={styles.infoRow}>
                      <View style={styles.infoIconWrap}>
                        <Ionicons
                          name="cash-outline"
                          size={18}
                          color="#6C2BD9"
                        />
                      </View>
                      <View style={styles.infoTextCol}>
                        <Text style={styles.infoLabel}>{t('monthly_rent')}</Text>
                        <Text
                          style={[
                            styles.infoValue,
                            { color: '#16A34A', fontWeight: '800' },
                          ]}
                        >
                          {tenant.rent.startsWith('₹') ? tenant.rent : `₹${tenant.rent}`}
                        </Text>
                      </View>
                    </View>
                  </>
                )}

                {Boolean(tenant.checkIn) && (
                  <>
                    <View style={styles.rowDivider} />
                    {/* 6. ORIGINAL CHECK-IN DATE */}
                    <View style={styles.infoRow}>
                      <View style={styles.infoIconWrap}>
                        <Ionicons
                          name="time-outline"
                          size={18}
                          color="#2563EB"
                        />
                      </View>
                      <View style={styles.infoTextCol}>
                        <Text style={styles.infoLabel}>{t('checkin_date_label')}</Text>
                        <Text style={styles.infoValue}>{tenant.checkIn}</Text>
                      </View>
                    </View>
                  </>
                )}

                {Boolean(tenant.aadharId) && (
                  <>
                    <View style={styles.rowDivider} />
                    {/* 7. AADHAAR ID */}
                    <View style={styles.infoRow}>
                      <View style={styles.infoIconWrap}>
                        <Ionicons
                          name="id-card-outline"
                          size={18}
                          color="#7C3AED"
                        />
                      </View>
                      <View style={styles.infoTextCol}>
                        <Text style={styles.infoLabel}>{t('aadhaar_card_number_label')}</Text>
                        <Text style={styles.infoValue}>{tenant.aadharId}</Text>
                      </View>
                    </View>
                  </>
                )}
              </View>

              {/* ACTION BUTTONS */}
              <View style={styles.actionsRow}>
                <TouchableOpacity
                  onPress={handleCall}
                  style={styles.callActionBtn}
                  activeOpacity={0.8}
                >
                  <Ionicons name="call" size={17} color="#FFFFFF" />
                  <Text style={styles.callActionText}>{t('call_tenant_btn')}</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  onPress={onClose}
                  style={styles.dismissBtn}
                  activeOpacity={0.7}
                >
                  <Text style={styles.dismissText}>{t('close')}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

export default TenantDetailsModal;

