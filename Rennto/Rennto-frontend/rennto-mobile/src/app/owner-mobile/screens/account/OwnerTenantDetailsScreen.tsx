import React, { useCallback, useMemo } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  TouchableOpacity,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  Platform,
  StatusBar,
  ListRenderItem,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { EmptyState } from '../../../../components/common/EmptyState';
import { useBuilding } from '../../../../context/BuildingContext';
import { useLanguage } from '../../../../utils/LanguageContext';
import { TenantAadhaarModal } from './components/TenantAadhaarModal';
import { TenantDetailsCard } from './components/TenantDetailsCard';
import { TenantPaymentHistoryModal } from './components/TenantPaymentHistoryModal';
import { TenantVacateTimeModal } from './components/TenantVacateTimeModal';
import { EnrichedTenant, TenantFilter } from './hooks/aadhaarDownloadUtils';
import { useOwnerTenantDetails } from './hooks/useOwnerTenantDetails';
import { styles } from './OwnerTenantDetailsScreen.styles';

export default function OwnerTenantDetailsScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const statusBarHeight =
    insets.top || (Platform.OS === 'android' ? StatusBar.currentHeight || 24 : 44);
  const { t } = useLanguage();
  const { property, allTenants } = useBuilding();

  const {
    searchQuery,
    setSearchQuery,
    activeFilter,
    setActiveFilter,
    refreshing,
    onRefresh,
    stats,
    filteredTenants,
    totalTenantsCount,
    revealedIds,
    downloadingId,
    selectedTenant,
    editAadhaarNumber,
    editAadhaarFrontUri,
    editAadhaarBackUri,
    savingAadhaar,
    paymentHistoryTenant,
    vacateTenant,
    editVacatedDate,
    setEditVacatedDate,
    editVacatedTime,
    setEditVacatedTime,
    savingVacate,
    toggleRevealAadhaar,
    openTenantModal,
    closeTenantModal,
    openPaymentHistoryModal,
    closePaymentHistoryModal,
    openVacateModal,
    closeVacateModal,
    updateAadhaarDigits,
    pickAadhaarPhoto,
    saveAadhaarDetails,
    saveVacateDetails,
    handleDownloadPress,
  } = useOwnerTenantDetails();

  const downloadLabel = t('download_aadhaar');

  const summaryCards = useMemo(
    () => [
      { key: 'total', label: t('total_label'), value: stats.total },
      { key: 'active', label: t('active'), value: stats.active, color: '#16A34A' },
      { key: 'vacated', label: t('vacated_label'), value: stats.vacated, color: '#B45309' },
      { key: 'aadhaar', label: t('aadhaar_short_label'), value: stats.withAadhaar, color: '#6D28D9' },
    ],
    [stats, t]
  );

  const filterChips = useMemo<{ key: TenantFilter; label: string }[]>(
    () => [
      { key: 'all', label: `${t('all')} (${stats.total})` },
      { key: 'active', label: `${t('active')} (${stats.active})` },
      { key: 'vacated', label: `${t('vacated_label')} (${stats.vacated})` },
      { key: 'blocked', label: `${t('blocked')} (${stats.blocked})` },
      { key: 'aadhaar', label: `${t('aadhaar_on_file')} (${stats.withAadhaar})` },
    ],
    [stats, t]
  );

  const renderTenantItem = useCallback<ListRenderItem<EnrichedTenant>>(
    ({ item }) => (
      <View style={{ paddingHorizontal: 16 }}>
        <TenantDetailsCard
          tenant={item}
          isRevealed={Boolean(revealedIds[item.id])}
          isDownloading={downloadingId === item.id}
          downloadLabel={downloadLabel}
          onToggleReveal={toggleRevealAadhaar}
          onOpenModal={openTenantModal}
          onOpenPaymentHistory={openPaymentHistoryModal}
          onOpenVacateModal={openVacateModal}
          onDownload={handleDownloadPress}
        />
      </View>
    ),
    [
      revealedIds,
      downloadingId,
      downloadLabel,
      toggleRevealAadhaar,
      openTenantModal,
      openPaymentHistoryModal,
      openVacateModal,
      handleDownloadPress,
    ]
  );

  const keyExtractor = useCallback((item: EnrichedTenant) => item.id, []);

  // Pass a JSX element (not an inline arrow function) so TextInput preserves focus while typing
  const listHeader = (
    <View>
      <View style={styles.summaryStrip}>
        {summaryCards.map((card) => (
          <View key={card.key} style={styles.statCard}>
            <Text style={[styles.statValue, card.color ? { color: card.color } : null]}>
              {card.value}
            </Text>
            <Text style={styles.statLabel} numberOfLines={1}>{card.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.searchWrap}>
        <View style={styles.searchBox}>
          <Ionicons name="search-outline" size={19} color="#64748B" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={t('search_tenant_details_placeholder')}
            placeholderTextColor="#94A3B8"
            style={styles.searchInput}
          />
          {Boolean(searchQuery) && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={18} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterScroll}
      >
        {filterChips.map((chip) => {
          const active = activeFilter === chip.key;
          return (
            <TouchableOpacity
              key={chip.key}
              style={[styles.filterChip, active && styles.filterChipActive]}
              onPress={() => setActiveFilter(chip.key)}
              activeOpacity={0.75}
            >
              <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                {chip.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );

  const listEmpty = (
    <EmptyState
      imageSource={require('../../../../../assets/images/empty_tenants.png')}
      title={t('no_tenants_found')}
      subtitle={
        totalTenantsCount === 0 && allTenants.length === 0
          ? t('no_tenants_allotted_yet')
          : t('no_tenants_match_search')
      }
    />
  );

  return (
    <View style={styles.container}>
      <FocusAwareStatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Top Downloading Popup */}
      {Boolean(downloadingId) && (
        <View
          style={{
            position: 'absolute',
            top: statusBarHeight + 8,
            left: 16,
            right: 16,
            zIndex: 50,
            backgroundColor: '#1E1B4B',
            borderRadius: 12,
            paddingHorizontal: 14,
            paddingVertical: 11,
            flexDirection: 'row',
            alignItems: 'center',
            gap: 10,
            shadowColor: '#000',
            shadowOffset: { width: 0, height: 4 },
            shadowOpacity: 0.2,
            shadowRadius: 8,
            elevation: 6,
          }}
        >
          <ActivityIndicator size="small" color="#FFFFFF" />
          <Text style={{ color: '#FFFFFF', fontSize: 13, fontWeight: '700', flex: 1 }}>
            Downloading Aadhaar to device...
          </Text>
        </View>
      )}

      {/* Header */}
      <View style={[styles.header, { paddingTop: statusBarHeight + 10 }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => navigation?.goBack?.()}
            style={styles.backBtn}
            activeOpacity={0.75}
            accessibilityLabel={t('back')}
          >
            <Ionicons name="arrow-back" size={20} color="#6D28D9" />
          </TouchableOpacity>
          <View style={styles.headerTitleWrap}>
            <Text style={styles.headerTitle}>{t('tenant_details')}</Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {property?.name || t('all_property_tenants_aadhaar')}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={onRefresh}
          style={styles.refreshBtn}
          activeOpacity={0.75}
          accessibilityLabel={t('refresh')}
        >
          <Ionicons name="refresh" size={19} color="#6D28D9" />
        </TouchableOpacity>
      </View>

      <FlatList
        data={filteredTenants}
        keyExtractor={keyExtractor}
        renderItem={renderTenantItem}
        ListHeaderComponent={listHeader}
        ListEmptyComponent={listEmpty}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          { paddingBottom: 32 },
          filteredTenants.length === 0 && { flexGrow: 1, justifyContent: 'center' },
        ]}
        keyboardShouldPersistTaps="handled"
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={7}
        removeClippedSubviews={Platform.OS === 'android'}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={['#6C2BD9']}
            tintColor="#6C2BD9"
          />
        }
      />

      <TenantAadhaarModal
        tenant={selectedTenant}
        aadhaarNumber={editAadhaarNumber}
        aadhaarFrontUri={editAadhaarFrontUri}
        aadhaarBackUri={editAadhaarBackUri}
        saving={savingAadhaar}
        onClose={closeTenantModal}
        onChangeAadhaarNumber={updateAadhaarDigits}
        onPickPhoto={pickAadhaarPhoto}
        onSave={saveAadhaarDetails}
      />

      <TenantPaymentHistoryModal
        tenant={paymentHistoryTenant}
        onClose={closePaymentHistoryModal}
      />

      <TenantVacateTimeModal
        tenant={vacateTenant}
        vacatedDate={editVacatedDate}
        vacatedTime={editVacatedTime}
        saving={savingVacate}
        onChangeDate={setEditVacatedDate}
        onChangeTime={setEditVacatedTime}
        onClose={closeVacateModal}
        onSave={saveVacateDetails}
      />
    </View>
  );
}
