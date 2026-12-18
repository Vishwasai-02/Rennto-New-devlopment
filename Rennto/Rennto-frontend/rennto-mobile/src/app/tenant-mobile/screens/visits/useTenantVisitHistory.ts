import { useState, useCallback, useMemo } from 'react';
import { Alert, Linking } from 'react-native';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useSilentLiveSync } from '../../../../hooks/useSilentLiveSync';
import { bookingApi, ScheduledVisitItem } from '../../../../services/api/bookingApi';
import { formatLocalDate } from '../home/HostelDetailsScreen/components/bookingDateUtils';
import { useLanguage } from '../../../../utils/LanguageContext';
import { localizeDayLabel, localizeSlotTitle } from '../../../../utils/translations/domainLabels';

function getDefaultRescheduleDate(): string {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  return formatLocalDate(tomorrow);
}

export type VisitFilter = 'All' | 'Upcoming' | 'Completed' | 'Cancelled';

export function useTenantVisitHistory() {
  const { t } = useLanguage();
  const [visits, setVisits] = useState<ScheduledVisitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<VisitFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  // Reschedule Modal State
  const [rescheduleTarget, setRescheduleTarget] = useState<ScheduledVisitItem | null>(null);
  const [newSelectedDay, setNewSelectedDay] = useState(getDefaultRescheduleDate);
  const [newSelectedSlot, setNewSelectedSlot] = useState('Evening (5 - 8 PM)');
  const [isRescheduling, setIsRescheduling] = useState(false);

  const fetchVisits = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await bookingApi.getMyScheduledVisits();
      const list = res?.data?.data || res?.data || [];
      setVisits(Array.isArray(list) ? list : []);
    } catch {
      // Fallback gracefully
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  const isFocused = useIsFocused();

  // Instant refresh when tenant opens screen
  useFocusEffect(
    useCallback(() => {
      fetchVisits();
    }, [fetchVisits])
  );

  // Background live sync every 5 seconds while tenant views visits
  useSilentLiveSync({
    fetcher: async () => {
      const res = await bookingApi.getMyScheduledVisits();
      const list = res?.data?.data || res?.data || [];
      if (Array.isArray(list)) {
        setVisits(list);
      }
      return list;
    },
    intervalMs: 5000,
    isFocused,
    requiredRole: 'TENANT',
    enabled: true,
  });

  const counts = useMemo(() => {
    const total = visits.length;
    const upcoming = visits.filter((v) => v.status === 'SCHEDULED').length;
    const completed = visits.filter((v) => v.status === 'COMPLETED').length;
    const cancelled = visits.filter(
      (v) => v.status === 'CANCELLED' || v.status === 'NO_SHOW'
    ).length;
    return { total, upcoming, completed, cancelled };
  }, [visits]);

  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      if (activeFilter === 'Upcoming' && v.status !== 'SCHEDULED') return false;
      if (activeFilter === 'Completed' && v.status !== 'COMPLETED') return false;
      if (
        activeFilter === 'Cancelled' &&
        v.status !== 'CANCELLED' &&
        v.status !== 'NO_SHOW'
      ) {
        return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const propMatch = (v.propertyName || '').toLowerCase().includes(q);
        const dateMatch = (v.visitDate || '').toLowerCase().includes(q);
        return propMatch || dateMatch;
      }
      return true;
    });
  }, [visits, activeFilter, searchQuery]);

  const handleCallCaretaker = (phone?: string) => {
    if (!phone) {
      Alert.alert(t('phone_not_available'), t('caretaker_phone_not_listed'));
      return;
    }
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleanPhone}`).catch(() => {
      Alert.alert(t('unable_to_dial'), t('please_call_directly', { phone }));
    });
  };

  const handleWhatsAppCaretaker = (phone?: string, propertyName?: string) => {
    if (!phone) {
      Alert.alert(t('whatsapp_not_available'), t('caretaker_phone_not_listed'));
      return;
    }
    const digits = phone.replace(/\D/g, '');
    const phoneWithCountry = digits.length === 10 ? `91${digits}` : digits;
    const message = encodeURIComponent(
      `Hello, I have a scheduled visit at ${propertyName || 'your property'}. Could you please guide me with the directions?`
    );
    Linking.openURL(`https://wa.me/${phoneWithCountry}?text=${message}`).catch(() => {
      Alert.alert(t('whatsapp_error'), t('could_not_open_messaging'));
    });
  };

  const handleCancelVisit = (visitId: string, propertyName: string) => {
    Alert.alert(
      t('cancel_scheduled_visit_q'),
      t('confirm_cancel_visit_property', { property: propertyName }),
      [
        { text: t('keep_visit_btn'), style: 'cancel' },
        {
          text: t('yes_cancel_btn'),
          style: 'destructive',
          onPress: async () => {
            try {
              setActionLoadingId(visitId);
              await bookingApi.cancelScheduledVisit(visitId, 'Cancelled by tenant');
              setVisits((prev) =>
                prev.map((v) => (v.id === visitId ? { ...v, status: 'CANCELLED' } : v))
              );
              Alert.alert(t('visit_cancelled'), t('scheduled_visit_cancelled_msg'));
            } catch {
              Alert.alert(t('error'), t('could_not_cancel_visit_retry'));
            } finally {
              setActionLoadingId(null);
            }
          },
        },
      ]
    );
  };

  const handleOpenRescheduleModal = (visit: ScheduledVisitItem) => {
    setRescheduleTarget(visit);
    setNewSelectedDay(getDefaultRescheduleDate());
    setNewSelectedSlot(visit.timeSlot || 'Evening (5 - 8 PM)');
  };

  const handleConfirmReschedule = async () => {
    if (!rescheduleTarget) return;
    try {
      setIsRescheduling(true);
      const res = await bookingApi.rescheduleScheduledVisit(rescheduleTarget.id, {
        selectedDay: newSelectedDay,
        timeSlot: newSelectedSlot,
      });
      const updatedItem = res?.data?.data || res?.data;
      if (updatedItem?.id) {
        setVisits((prev) =>
          prev.map((v) =>
            v.id === updatedItem.id ? { ...v, ...updatedItem, status: 'SCHEDULED' } : v
          )
        );
      } else {
        setVisits((prev) =>
          prev.map((v) =>
            v.id === rescheduleTarget.id
              ? { ...v, timeSlot: newSelectedSlot, status: 'SCHEDULED' }
              : v
          )
        );
      }
      setRescheduleTarget(null);
      Alert.alert(
        t('visit_rescheduled_title'),
        t('visit_updated_to_msg', {
          day: localizeDayLabel(newSelectedDay, t),
          slot: localizeSlotTitle(newSelectedSlot, t),
        })
      );
    } catch {
      Alert.alert(t('reschedule_failed_title'), t('could_not_reschedule_visit_retry'));
    } finally {
      setIsRescheduling(false);
    }
  };

  return {
    loading,
    refreshing,
    activeFilter,
    setActiveFilter,
    searchQuery,
    setSearchQuery,
    actionLoadingId,
    rescheduleTarget,
    setRescheduleTarget,
    newSelectedDay,
    setNewSelectedDay,
    newSelectedSlot,
    setNewSelectedSlot,
    isRescheduling,
    fetchVisits,
    counts,
    filteredVisits,
    handleCallCaretaker,
    handleWhatsAppCaretaker,
    handleCancelVisit,
    handleOpenRescheduleModal,
    handleConfirmReschedule,
  };
}
