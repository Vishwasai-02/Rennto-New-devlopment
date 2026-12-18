import React from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../../../../utils/LanguageContext';
import {
  localizeDayLabel,
  localizeSlotTitle,
} from '../../../../utils/translations/domainLabels';
import { ScheduledVisitItem } from '../../../../services/api/bookingApi';
import styles from './OwnerVisitsScreen.styles';

interface OwnerVisitCardProps {
  item: ScheduledVisitItem;
  isActionLoading: boolean;
  onCall: (phone: string) => void;
  onWhatsApp: (phone: string, name: string, propertyName: string) => void;
  onComplete: (visitId: string) => void;
  onCancel: (visitId: string, name: string) => void;
}

export const OwnerVisitCard: React.FC<OwnerVisitCardProps> = ({
  item,
  isActionLoading,
  onCall,
  onWhatsApp,
  onComplete,
  onCancel,
}) => {
  const { t } = useLanguage();
  const isUpcoming = item.status === 'SCHEDULED';
  const isCompleted = item.status === 'COMPLETED';
  const isCancelled = item.status === 'CANCELLED' || item.status === 'NO_SHOW';

  return (
    <View style={styles.card}>
      {/* Card Header: Property Name + Status Badge */}
      <View style={styles.cardHeader}>
        <View style={styles.propertyInfoCol}>
          <Text style={styles.propertyName} numberOfLines={1}>
            {item.propertyName || t('hostel_property')}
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
            {isUpcoming ? t('upcoming') : isCompleted ? t('completed') : t('cancelled')}
          </Text>
        </View>
      </View>

      {/* Visit Schedule Banner: Date & Time Slot */}
      <View style={styles.scheduleBanner}>
        <View style={styles.scheduleItem}>
          <Text style={styles.scheduleText}>
            {item.visitDate ? localizeDayLabel(item.visitDate, t) : t('today')}
          </Text>
        </View>
        <View style={styles.scheduleDivider} />
        <View style={styles.scheduleItem}>
          <Ionicons name="time" size={15} color="#7C3AED" />
          <Text style={styles.scheduleText}>
            {item.timeSlot ? localizeSlotTitle(item.timeSlot, t) : t('any_time')}
          </Text>
        </View>
      </View>

      {/* Visitor Profile Details */}
      <View style={styles.visitorSection}>
        <View style={styles.visitorAvatar}>
          <Ionicons name="person" size={18} color="#7C3AED" />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.visitorName}>{item.visitorName || t('prospect_label')}</Text>
          <Text style={styles.visitorPhone}>{item.visitorPhone || ''}</Text>
        </View>
        <View style={styles.contactIconBtnsRow}>
          <TouchableOpacity
            style={styles.callCircleBtn}
            onPress={() => onCall(item.visitorPhone)}
            activeOpacity={0.8}
          >
            <Ionicons name="call" size={16} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.whatsappCircleBtn}
            onPress={() =>
              onWhatsApp(
                item.visitorPhone,
                item.visitorName,
                item.propertyName
              )
            }
            activeOpacity={0.8}
          >
            <Ionicons name="logo-whatsapp" size={16} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      {item.notes ? (
        <View style={styles.notesBox}>
          <Ionicons name="chatbubble-ellipses-outline" size={14} color="#64748B" />
          <Text style={styles.notesText}>{item.notes}</Text>
        </View>
      ) : null}

      {/* Status Action Buttons for Upcoming Visits */}
      {isUpcoming && (
        <View style={styles.actionsFooter}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.completeBtn]}
            onPress={() => onComplete(item.id)}
            disabled={isActionLoading}
            activeOpacity={0.85}
          >
            {isActionLoading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <>
                <Ionicons name="checkmark-circle-outline" size={16} color="#FFFFFF" />
                <Text style={styles.completeBtnText}>{t('mark_completed')}</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.actionBtn, styles.cancelBtn]}
            onPress={() => onCancel(item.id, item.visitorName)}
            disabled={isActionLoading}
            activeOpacity={0.85}
          >
            <Ionicons name="close-circle-outline" size={16} color="#EF4444" />
            <Text style={styles.cancelBtnText}>{t('cancel')}</Text>
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};
