import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScheduledVisitItem } from '../../../../services/api/bookingApi';
import styles from './TenantVisitHistoryScreen.styles';
import { useLanguage } from '../../../../utils/LanguageContext';
import {
  localizeDayLabel,
  localizeSharingText,
  localizeSlotTitle,
} from '../../../../utils/translations/domainLabels';

interface VisitHistoryCardProps {
  item: ScheduledVisitItem;
  isActionLoading: boolean;
  onCall: (phone?: string) => void;
  onWhatsApp: (phone?: string, propertyName?: string) => void;
  onReschedule: (item: ScheduledVisitItem) => void;
  onCancel: (visitId: string, propertyName: string) => void;
}

export const VisitHistoryCard: React.FC<VisitHistoryCardProps> = ({
  item,
  isActionLoading,
  onCall,
  onWhatsApp,
  onReschedule,
  onCancel,
}) => {
  const { t } = useLanguage();
  const isUpcoming = item.status === 'SCHEDULED';
  const isCompleted = item.status === 'COMPLETED';
  const isCancelled = item.status === 'CANCELLED' || item.status === 'NO_SHOW';

  return (
    <View style={styles.card}>
      {/* Header: Property Title + Status Badge */}
      <View style={styles.cardHeader}>
        <View style={styles.propertyInfoCol}>
          <Text style={styles.propertyName} numberOfLines={1}>
            {item.propertyName || t('hostel_visit_fallback')}
          </Text>
          {item.propertyAddress ? (
            <View style={styles.addressRow}>
              <Ionicons name="location-outline" size={13} color="#64748B" />
              <Text style={styles.propertyAddress} numberOfLines={1}>
                {item.propertyAddress}
              </Text>
            </View>
          ) : null}
        </View>
        <View
          style={[
            styles.statusPill,
            isUpcoming && styles.statusPillUpcoming,
            isCompleted && styles.statusPillCompleted,
            isCancelled && styles.statusPillCancelled,
          ]}
        >
          <Text
            style={[
              styles.statusPillText,
              isUpcoming && styles.statusPillTextUpcoming,
              isCompleted && styles.statusPillTextCompleted,
              isCancelled && styles.statusPillTextCancelled,
            ]}
          >
            {isUpcoming ? `${t('upcoming')} 📅` : isCompleted ? `${t('completed')} ✅` : `${t('cancelled')} ⚠️`}
          </Text>
        </View>
      </View>

      {/* Visit Schedule Banner */}
      <View style={styles.scheduleBanner}>
        <View style={styles.scheduleItem}>
          <Ionicons name="calendar" size={15} color="#7C3AED" />
          <Text style={styles.scheduleText}>{localizeDayLabel(item.visitDate, t)}</Text>
        </View>
        <View style={styles.scheduleDivider} />
        <View style={styles.scheduleItem}>
          <Ionicons name="time" size={15} color="#7C3AED" />
          <Text style={styles.scheduleText}>{localizeSlotTitle(item.timeSlot, t)}</Text>
        </View>
      </View>

      {/* Caretaker / Warden Info */}
      <View style={styles.wardenRow}>
        <View style={styles.wardenAvatar}>
          <Ionicons name="person" size={16} color="#7C3AED" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.wardenLabel}>{t('property_caretaker_warden')}</Text>
          <Text style={styles.wardenName}>
            {item.ownerName || t('hostel_caretaker_label')}
          </Text>
        </View>
        <View style={styles.contactIconBtnsRow}>
          <TouchableOpacity
            style={styles.callCircleBtn}
            onPress={() => onCall(item.ownerMobile)}
            activeOpacity={0.8}
          >
            <Ionicons name="call" size={15} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.whatsappCircleBtn}
            onPress={() => onWhatsApp(item.ownerMobile, item.propertyName)}
            activeOpacity={0.8}
          >
            <Ionicons name="logo-whatsapp" size={15} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Preferences */}
      {(item.sharingPreference || item.acPreference) && (
        <View style={styles.metaRow}>
          {item.sharingPreference ? (
            <View style={styles.metaChip}>
              <Ionicons name="bed-outline" size={13} color="#475569" />
              <Text style={styles.metaChipText}>{localizeSharingText(item.sharingPreference, t)}</Text>
            </View>
          ) : null}
          {item.acPreference ? (
            <View style={styles.metaChip}>
              <Ionicons name="snow-outline" size={13} color="#0284C7" />
              <Text style={[styles.metaChipText, { color: '#0284C7' }]}>
                {item.acPreference.toUpperCase() === 'AC' ? t('ac_label') : t('non_ac_label')}
              </Text>
            </View>
          ) : null}
        </View>
      )}
      {/* Cancelled Notice if cancelled */}
      {isCancelled && item.notes ? (
        <View style={styles.cancelledNotesBox}>
          <Ionicons name="alert-circle" size={14} color="#EF4444" />
          <Text style={styles.cancelledNotesText}>{item.notes}</Text>
        </View>
      ) : null}

      {/* Actions for Upcoming visits */}
      {isUpcoming && (
        <View style={styles.actionsFooter}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.rescheduleBtn]}
            onPress={() => onReschedule(item)}
            disabled={isActionLoading}
            activeOpacity={0.85}
          >
            <Ionicons name="sync-outline" size={15} color="#7C3AED" />
            <Text style={styles.rescheduleBtnText}>{t('reschedule_visit_btn')}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.cancelBtn]}
            onPress={() => onCancel(item.id, item.propertyName)}
            disabled={isActionLoading}
            activeOpacity={0.85}
          >
            <Ionicons name="close-circle-outline" size={15} color="#EF4444" />
            <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};
