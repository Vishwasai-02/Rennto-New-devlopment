import React, { useState, useCallback, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { Ionicons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { useSilentLiveSync } from '../../../../hooks/useSilentLiveSync';
import { bookingApi, ScheduledVisitItem } from '../../../../services/api/bookingApi';
import { extractOwnerVisitsList } from '../../../../services/api/ownerNotificationUtils';
import styles from './OwnerVisitsScreen.styles';
import { OwnerVisitCard } from './OwnerVisitCard';
import { useLanguage } from '../../../../utils/LanguageContext';
import { useOwnerAccount } from '../../../../context/OwnerAccountContext';

export interface OwnerVisitsScreenProps {
  navigation?: any;
}

type VisitFilter = 'All' | 'Upcoming' | 'Completed' | 'Cancelled';

export function OwnerVisitsScreen({ navigation }: OwnerVisitsScreenProps) {
  const { t } = useLanguage();
  const { selectedAccount } = useOwnerAccount();
  const activePropertyCode =
    selectedAccount?.id && String(selectedAccount.id).startsWith('PRP-')
      ? String(selectedAccount.id)
      : undefined;
  const insets = useSafeAreaInsets();

  const [visits, setVisits] = useState<ScheduledVisitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeFilter, setActiveFilter] = useState<VisitFilter>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);

  const fetchVisits = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);

      const res = await bookingApi.getOwnerScheduledVisits(
        activePropertyCode ? { propertyCode: activePropertyCode } : undefined
      );
      const list = extractOwnerVisitsList<ScheduledVisitItem>(res?.data);
      setVisits(list);
    } catch (err: any) {
      // Keep existing list on network fallback
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [activePropertyCode]);

  const isFocused = useIsFocused();

  // Instant refresh whenever screen gains focus
  useFocusEffect(
    useCallback(() => {
      fetchVisits();
    }, [fetchVisits])
  );

  // Background live sync every 5 seconds while owner holds the screen
  useSilentLiveSync({
    fetcher: async () => {
      const res = await bookingApi.getOwnerScheduledVisits(
        activePropertyCode ? { propertyCode: activePropertyCode } : undefined
      );
      const list = extractOwnerVisitsList<ScheduledVisitItem>(res?.data);
      setVisits(list);
      return list;
    },
    intervalMs: 5000,
    isFocused,
    requiredRole: 'OWNER',
    enabled: true,
  });

  const counts = useMemo(() => {
    const total = visits.length;
    const norm = (s?: string) => String(s || '').trim().toUpperCase();
    const upcoming = visits.filter((v) => norm(v.status) === 'SCHEDULED').length;
    const completed = visits.filter((v) => norm(v.status) === 'COMPLETED').length;
    const cancelled = visits.filter(
      (v) => norm(v.status) === 'CANCELLED' || norm(v.status) === 'NO_SHOW'
    ).length;
    return { total, upcoming, completed, cancelled };
  }, [visits]);

  const filteredVisits = useMemo(() => {
    return visits.filter((v) => {
      const statusNorm = String(v.status || '').trim().toUpperCase();
      // 1. Status Filter
      if (activeFilter === 'Upcoming' && statusNorm !== 'SCHEDULED') return false;
      if (activeFilter === 'Completed' && statusNorm !== 'COMPLETED') return false;
      if (activeFilter === 'Cancelled' && statusNorm !== 'CANCELLED' && statusNorm !== 'NO_SHOW') return false;

      // 2. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const nameMatch = (v.visitorName || '').toLowerCase().includes(q);
        const phoneMatch = (v.visitorPhone || '').toLowerCase().includes(q);
        const propMatch = (v.propertyName || '').toLowerCase().includes(q);
        return nameMatch || phoneMatch || propMatch;
      }

      return true;
    });
  }, [visits, activeFilter, searchQuery]);

  const handleCallVisitor = (phone: string) => {
    if (!phone) return;
    const cleanPhone = phone.replace(/[^0-9+]/g, '');
    Linking.openURL(`tel:${cleanPhone}`).catch(() => {
      Alert.alert(t('unable_to_dial'), t('please_call_directly', { phone }));
    });
  };

  const handleWhatsAppVisitor = (phone: string, name: string, propertyName: string) => {
    if (!phone) return;
    const digits = phone.replace(/\D/g, '');
    const phoneWithCountry = digits.length === 10 ? `91${digits}` : digits;
    const message = encodeURIComponent(
      `Hello ${name || 'Visitor'}, thank you for scheduling a visit at ${propertyName || 'our property'}. I will be waiting to assist you at reception. Let me know if you need directions!`
    );
    Linking.openURL(`https://wa.me/${phoneWithCountry}?text=${message}`).catch(() => {
      Alert.alert(t('whatsapp_error'), t('could_not_open_messaging'));
    });
  };

  const handleUpdateStatus = async (visitId: string, targetStatus: 'Completed' | 'Cancelled') => {
    try {
      setActionLoadingId(visitId);
      await bookingApi.updateOwnerScheduledVisitStatus(visitId, targetStatus);
      // Optimistic update
      setVisits((prev) =>
        prev.map((v) =>
          v.id === visitId
            ? { ...v, status: targetStatus === 'Completed' ? 'COMPLETED' : 'CANCELLED' }
            : v
        )
      );
      Alert.alert(
        targetStatus === 'Completed' ? `${t('visit_completed')} ✅` : t('visit_cancelled'),
        targetStatus === 'Completed'
          ? t('visit_marked_completed')
          : t('visit_marked_cancelled')
      );
    } catch (err: any) {
      Alert.alert(t('update_failed'), t('could_not_update_visit'));
    } finally {
      setActionLoadingId(null);
    }
  };

  const confirmCancellation = (visitId: string, name: string) => {
    Alert.alert(
      t('cancel_visit_appointment'),
      t('cancel_visit_confirm', { name }),
      [
        { text: t('keep_scheduled'), style: 'cancel' },
        {
          text: t('yes_cancel_visit'),
          style: 'destructive',
          onPress: () => handleUpdateStatus(visitId, 'Cancelled'),
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <FocusAwareStatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Top Gradient Header */}
      <View style={[styles.headerGradient, { paddingTop: insets.top + 8 }]}>
        <View style={styles.headerRow}>
          <TouchableOpacity
            style={styles.backButton}
            onPress={() => navigation?.goBack?.()}
            activeOpacity={0.8}
          >
            <Ionicons name="arrow-back" size={20} color="#FFFFFF" />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: 12 }}>
            <Text style={styles.headerTitle}>{t('scheduled_visits')}</Text>
            <Text style={styles.headerSubtitle}>{t('prospect_walkthroughs')}</Text>
          </View>
          <TouchableOpacity
            style={styles.refreshIconBtn}
            onPress={() => fetchVisits(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="refresh" size={19} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={17} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder={t('search_visitor_phone_hostel')}
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={17} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Pills */}
        <View style={styles.filterPillsRow}>
          {(['All', 'Upcoming', 'Completed', 'Cancelled'] as VisitFilter[]).map((tab) => {
            const active = activeFilter === tab;
            const count =
              tab === 'All'
                ? counts.total
                : tab === 'Upcoming'
                ? counts.upcoming
                : tab === 'Completed'
                ? counts.completed
                : counts.cancelled;

            return (
              <TouchableOpacity
                key={tab}
                style={[styles.filterPill, active && styles.filterPillActive]}
                onPress={() => setActiveFilter(tab)}
                activeOpacity={0.8}
              >
                <Text style={[styles.filterPillText, active && styles.filterPillTextActive]}>
                  {tab === 'All'
                    ? t('all')
                    : tab === 'Upcoming'
                    ? t('upcoming')
                    : tab === 'Completed'
                    ? t('completed')
                    : t('cancelled')}
                </Text>
                <View style={[styles.filterBadge, active && styles.filterBadgeActive]}>
                  <Text style={[styles.filterBadgeText, active && styles.filterBadgeTextActive]}>
                    {count}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Main Content */}
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchVisits(true)}
            colors={['#7C3AED']}
            tintColor="#7C3AED"
          />
        }
      >
        {loading && !refreshing ? (
          <View style={styles.centerContainer}>
            <ActivityIndicator size="large" color="#7C3AED" />
            <Text style={styles.loadingText}>{t('loading_scheduled_visits')}</Text>
          </View>
        ) : filteredVisits.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyTitle}>{t('no_visits_found')}</Text>
            <Text style={styles.emptySub}>
              {searchQuery
                ? t('no_visits_match_search')
                : activeFilter === 'Upcoming'
                ? t('no_upcoming_visits')
                : t('owner_visits_appear_here')}
            </Text>
          </View>
        ) : (
          filteredVisits.map((item) => (
            <OwnerVisitCard
              key={item.id}
              item={item}
              isActionLoading={actionLoadingId === item.id}
              onCall={handleCallVisitor}
              onWhatsApp={handleWhatsAppVisitor}
              onComplete={(visitId) => handleUpdateStatus(visitId, 'Completed')}
              onCancel={confirmCancellation}
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

export default OwnerVisitsScreen;
