import React, { useState, useCallback, useEffect, useMemo, useRef } from 'react';
import { View, Text, ScrollView, Alert, RefreshControl, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaView } from 'react-native-safe-area-context';
import { FocusAwareStatusBar } from '../../../../components/common/FocusAwareStatusBar';
import { useFocusEffect } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { RootStackParamList } from '../../../../navigation/navigation.types';
import { screenStyles } from './css/BuildingScreen.styles';
import { floorStyles } from './css/BuildingFloor.styles';
import { useBuildingManager } from './hooks/useBuildingManager';
import { HeaderHero } from './components/HeaderHero';
import { StatsOverview } from './components/StatsOverview';
import { ViewModeToggle } from './components/ViewModeToggle';
import { FloorSidebar } from './components/FloorSidebar';
import { RoomGridCard } from './components/RoomGridCard';
import { ListViewSection } from './components/ListViewSection';
import { TenantRegistrationModal } from './components/TenantRegistrationModal';
import { TenantsListModal } from './components/TenantsListModal';
import { ComingSoonView } from './components/ComingSoonView';
import { OwnerNavTabKey, Room, Tenant } from './domain/building.types';
import { useIssues } from '../../../../context/IssuesContext';
import { useOwnerLiveBadges } from '../../hooks/useOwnerLiveBadges';
import { useOwnerAccount } from '../../../../context/OwnerAccountContext';
import { useLanguage } from '../../../../utils/LanguageContext';
import { useRealtimeEvents } from '../../../../hooks/useRealtimeEvents';
import { OwnerQuickIssuesModal } from './components/OwnerQuickIssuesModal';

type Props = NativeStackScreenProps<RootStackParamList, 'OwnerDashboard'>;

export function OwnerDashboardScreen({ navigation }: Props) {
  const { t } = useLanguage();
  const [isIssueModalOpen, setIsIssueModalOpen] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [activeOwnerPhone, setActiveOwnerPhone] = useState<string | null>(null);
  const { issues, markAllRead } = useIssues();
  const { totalBellCount } = useOwnerLiveBadges();
  useRealtimeEvents({ enabled: true, intervalMs: 5000 });
  const { accounts, selectedAccount, loadAccounts, logoutActiveAccount } = useOwnerAccount();
  const {
    property,
    floors,
    filteredFloors,
    activeFloorIndex,
    filterMode,
    viewMode,
    activeNav,
    totalRooms,
    totalBeds,
    occupiedBeds,
    vacantBeds,
    allTenants,
    isLoading,
    refreshBuildingData,
    resetBuildingData,
    modalVisible,
    selectedFloor,
    selectedRoomId,
    tenantsListModalVisible,
    activeRoomTenants,
    setActiveNav,
    setViewMode,
    setModalVisible,
    setTenantsListModalVisible,
    handleSelectFloor,
    handleToggleFilter,
    handleOpenAddTenant,
    handleOpenTenantsList,
    handleSaveTenant,
    handleDeleteTenant,
    handleBlockTenant,
    handleUnblockTenant,
    isTenantBlocked,
  } = useBuildingManager();

  // Reload registered owner and property layout whenever dashboard is focused or active account switches
  const lastAccountsSyncRef = useRef<number>(0);
  useFocusEffect(
    useCallback(() => {
      AsyncStorage.getItem('ownerPhone').then((p) => {
        const clean = p ? p.trim().replace(/\D/g, '').slice(-10) : '';
        setActiveOwnerPhone(clean);
      });
      const now = Date.now();
      if (now - lastAccountsSyncRef.current > 15000) {
        lastAccountsSyncRef.current = now;
        loadAccounts();
      }
      refreshBuildingData();
    }, [loadAccounts, refreshBuildingData])
  );

  useEffect(() => {
    if (selectedAccount?.phone) {
      setActiveOwnerPhone(String(selectedAccount.phone).replace(/\D/g, '').slice(-10));
    }
  }, [selectedAccount?.id, selectedAccount?.phone]);

  const handleRefresh = useCallback(async () => {
    setRefreshing(true);
    await refreshBuildingData();
    setRefreshing(false);
  }, [refreshBuildingData]);

  const handleLogout = () => {
    const hasOtherAccounts = Array.isArray(accounts) && accounts.length > 1;
    const activeLabel =
      property?.name || selectedAccount?.property_name || selectedAccount?.name || 'this account';
    const message = hasOtherAccounts
      ? `Are you sure you want to log out from ${activeLabel}? You will be switched to your next logged-in account.`
      : t('logout_confirm') || 'Are you sure you want to log out?';

    Alert.alert(t('logout') || 'Log Out', message, [
      { text: t('cancel') || 'Cancel', style: 'cancel' },
      {
        text: t('logout') || 'Log Out',
        style: 'destructive',
        onPress: async () => {
          try {
            const result = await logoutActiveAccount(resetBuildingData);
            if (result.loggedOutAll) {
              const rootNav = navigation?.getParent?.() || navigation;
              rootNav?.reset({
                index: 0,
                routes: [{ name: 'RoleSelection', params: { skipSplash: true } }],
              });
              return;
            }
            const nextPhone = result.nextAccount?.phone
              ? String(result.nextAccount.phone).replace(/\D/g, '').slice(-10)
              : '';
            setActiveOwnerPhone(nextPhone);
            await refreshBuildingData();
          } catch {
            // silent
          }
        },
      },
    ]);
  };

  const isHomeTab = activeNav === 'Home' || activeNav === 'Dashboard';
  const currentFloor = filteredFloors[activeFloorIndex] || filteredFloors[0];

  const liveSelectedFloor = useMemo(
    () => (selectedFloor ? floors.find((f) => f.id === selectedFloor.id) || selectedFloor : null),
    [floors, selectedFloor]
  );
  const liveSelectedRoom = useMemo(
    () => (selectedRoomId ? liveSelectedFloor?.rooms.find((r) => r.id === selectedRoomId) || null : null),
    [liveSelectedFloor, selectedRoomId]
  );

  // Compute tenants belonging to the currently selected floor (respecting filters & blocked status)
  const currentFloorTenants = useMemo(() => {
    if (!currentFloor || !currentFloor.rooms) return [];
    return currentFloor.rooms.flatMap((room: Room) =>
      (room.tenants || []).map((tenant: Tenant) => {
        const isBlocked =
          tenant.status === 'Blocked' ||
          Boolean(tenant.isBlocked) ||
          Boolean(isTenantBlocked?.(tenant.name));
        return {
          ...tenant,
          status: isBlocked ? 'Blocked' : tenant.status || 'Active',
          isBlocked,
          floorLabel: currentFloor.label,
          roomLabel: room.label || String(room.roomNo),
        };
      })
    );
  }, [currentFloor, isTenantBlocked]);

  // Prevent flashing stale data or another owner's property
  const cleanPropPhone = property?.ownerPhone ? property.ownerPhone.replace(/\D/g, '').slice(-10) : '';
  const isOwnerMismatch = Boolean(activeOwnerPhone && cleanPropPhone && activeOwnerPhone !== cleanPropPhone);
  const isInitialLoading = isOwnerMismatch || (isLoading && !property?.name && floors.length === 0);

  if (isInitialLoading) {
    return (
      <View style={{ flex: 1, backgroundColor: '#6C2BD9', justifyContent: 'center', alignItems: 'center' }}>
        <FocusAwareStatusBar barStyle="light-content" translucent backgroundColor="transparent" />
        <ActivityIndicator size="large" color="#FFFFFF" />
        <Text style={{ color: '#FFFFFF', marginTop: 14, fontSize: 15, fontWeight: '700' }}>
          {t('loading_dashboard') || 'Loading your property dashboard...'}
        </Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: '#6C2BD9' }}>
      {/* Consistent status bar - does NOT change color when scrolling upwards */}
      <FocusAwareStatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      <SafeAreaView style={screenStyles.safeArea} edges={['left', 'right', 'bottom']}>
        <View style={screenStyles.container}>
          {/* 1. TOP PURPLE GRADIENT HERO */}
          <HeaderHero
            property={property}
            totalRooms={totalRooms}
            unreadCount={totalBellCount}
            onNotificationPress={() => {
              (navigation as any)?.navigate?.('OwnerNotifications');
            }}
            onLogoutPress={handleLogout}
          />

          {/* 2. MAIN CONTENT (HOME BUILDING VIEW OR COMING SOON TAB) */}
          {isHomeTab ? (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={screenStyles.scrollContent}
              bounces={true}
              scrollEventThrottle={16}
              refreshControl={
                <RefreshControl
                  refreshing={refreshing}
                  onRefresh={handleRefresh}
                  colors={['#6C2BD9']}
                  tintColor="#6C2BD9"
                />
              }
            >
              {/* 3 STATS CARDS (TOTAL, OCCUPIED, VACANT) */}
              <StatsOverview
                totalBeds={totalBeds}
                occupiedBeds={occupiedBeds}
                vacantBeds={vacantBeds}
                filterMode={filterMode}
                onToggleFilter={handleToggleFilter}
              />

              {/* SEGMENTED TOGGLE (FLOOR VIEW / LIST VIEW) */}
              <ViewModeToggle
                viewMode={viewMode}
                onSelectViewMode={setViewMode}
              />

              {/* FLOOR VIEW OR LIST VIEW (both maintain left FloorSidebar for seamless floor switching) */}
              <View style={floorStyles.floorPlanRow}>
                <FloorSidebar
                  floors={filteredFloors}
                  activeFloorIndex={activeFloorIndex}
                  onSelectFloor={handleSelectFloor}
                />

                {viewMode === 'floor' ? (
                  currentFloor && (
                    <RoomGridCard
                      floor={currentFloor}
                      onOpenAddTenant={handleOpenAddTenant}
                      onOpenTenantsList={handleOpenTenantsList}
                    />
                  )
                ) : (
                  <ListViewSection
                    floor={currentFloor}
                    floors={filteredFloors}
                    activeFloorIndex={activeFloorIndex}
                    onSelectFloor={handleSelectFloor}
                    tenants={currentFloorTenants}
                    allTenants={allTenants}
                    onDeleteTenant={handleDeleteTenant}
                    onBlockTenant={handleBlockTenant}
                    onUnblockTenant={handleUnblockTenant}
                    isTenantBlocked={isTenantBlocked}
                  />
                )}
              </View>
            </ScrollView>
          ) : (
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={screenStyles.scrollContent}
            >
              <ComingSoonView
                tab={activeNav}
                onBackToHome={() => setActiveNav('Home')}
              />
            </ScrollView>
          )}

          {/* 3. TENANT REGISTRATION / ALLOTMENT MODAL */}
          <TenantRegistrationModal
            visible={modalVisible}
            floor={liveSelectedFloor}
            roomId={selectedRoomId}
            onClose={() => setModalVisible(false)}
            onSaveTenant={handleSaveTenant}
            isTenantBlocked={isTenantBlocked}
          />

          {/* 4. TENANTS LIST MODAL (VIEW ROOM OCCUPANTS) */}
          <TenantsListModal
            visible={tenantsListModalVisible}
            tenants={liveSelectedRoom?.tenants ?? activeRoomTenants}
            totalBeds={liveSelectedRoom ? Math.max(1, Number(liveSelectedRoom.beds) || 1) : undefined}
            onClose={() => setTenantsListModalVisible(false)}
            onDeleteTenant={handleDeleteTenant}
            onBlockTenant={handleBlockTenant}
            onUnblockTenant={handleUnblockTenant}
            isTenantBlocked={isTenantBlocked}
            onAddTenantPress={() => {
              if (liveSelectedFloor && selectedRoomId) {
                handleOpenAddTenant(liveSelectedFloor, selectedRoomId);
              } else {
                setModalVisible(true);
              }
            }}
          />

          {/* 5. QUICK ISSUES MODAL (OPENS ON BELL ICON TAP) */}
          <OwnerQuickIssuesModal
            visible={isIssueModalOpen}
            onClose={() => setIsIssueModalOpen(false)}
            issues={issues}
            onSelectIssue={() => {
              (navigation as any)?.navigate?.('Issues');
            }}
            onViewAllIssues={() => {
              (navigation as any)?.navigate?.('Issues');
            }}
            onMarkAllRead={markAllRead}
          />
        </View>
      </SafeAreaView>
    </View>
  );
}

export default OwnerDashboardScreen;
