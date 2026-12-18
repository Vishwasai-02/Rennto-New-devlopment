import React from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import styles from './TenantVisitHistoryScreen.styles';
import { useTenantVisitHistory, VisitFilter } from './useTenantVisitHistory';
import { VisitHistoryCard } from './VisitHistoryCard';
import { VisitRescheduleModal } from './VisitRescheduleModal';
import { useLanguage } from '../../../../utils/LanguageContext';

export interface TenantVisitHistoryScreenProps {
  navigation?: any;
}

export function TenantVisitHistoryScreen({ navigation }: TenantVisitHistoryScreenProps) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const {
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
  } = useTenantVisitHistory();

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
            <Text style={styles.headerTitle}>{t('my_scheduled_visits')} 📅</Text>
            <Text style={styles.headerSubtitle}>{t('guided_property_tours')}</Text>
          </View>
          <TouchableOpacity
            style={styles.refreshIconBtn}
            onPress={() => fetchVisits(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="refresh" size={19} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={styles.searchContainer}>
          <Ionicons name="search-outline" size={17} color="#94A3B8" />
          <TextInput
            style={styles.searchInput}
            placeholder={t('search_by_hostel_name')}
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
            <View style={styles.emptyIconWrap}>
              <Ionicons name="calendar-outline" size={38} color="#7C3AED" />
            </View>
            <Text style={styles.emptyTitle}>{t('no_visits_found')}</Text>
            <Text style={styles.emptySub}>
              {searchQuery
                ? t('no_visits_match_search')
                : activeFilter === 'Upcoming'
                ? t('no_upcoming_visits')
                : t('visits_appear_here')}
            </Text>
            <TouchableOpacity
              style={styles.exploreHostelsBtn}
              onPress={() => navigation?.navigate?.('TenantHome')}
              activeOpacity={0.85}
            >
              <Text style={styles.exploreHostelsBtnText}>{t('explore_hostels')}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          filteredVisits.map((item) => (
            <VisitHistoryCard
              key={item.id}
              item={item}
              isActionLoading={actionLoadingId === item.id}
              onCall={handleCallCaretaker}
              onWhatsApp={handleWhatsAppCaretaker}
              onReschedule={handleOpenRescheduleModal}
              onCancel={handleCancelVisit}
            />
          ))
        )}
      </ScrollView>

      {/* Reschedule Modal */}
      <VisitRescheduleModal
        rescheduleTarget={rescheduleTarget}
        newSelectedDay={newSelectedDay}
        setNewSelectedDay={setNewSelectedDay}
        newSelectedSlot={newSelectedSlot}
        setNewSelectedSlot={setNewSelectedSlot}
        isRescheduling={isRescheduling}
        onClose={() => setRescheduleTarget(null)}
        onConfirm={handleConfirmReschedule}
      />
    </View>
  );
}

export default TenantVisitHistoryScreen;
