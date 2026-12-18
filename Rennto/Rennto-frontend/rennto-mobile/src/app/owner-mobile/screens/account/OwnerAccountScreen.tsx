import React from "react";
import {
  StatusBar,
  View,
  RefreshControl,
  Animated,
  Platform,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { FocusAwareStatusBar } from "../../../../components/common/FocusAwareStatusBar";
import OfflineView from "../../../../components/OfflineView";
import LanguageSelector from "../../../../components/LanguageSelector";
import styles from "./OwnerAccountScreen.styles";
import { OwnerAccountHeader } from "./components/OwnerAccountHeader";
import { OwnerGeneralDetailsSection } from "./components/OwnerGeneralDetailsSection";
import { OwnerQuickActionsSection } from "./components/OwnerQuickActionsSection";
import { OwnerAccountSettingsSection } from "./components/OwnerAccountSettingsSection";
import { OwnerProfileEditModal } from "./components/OwnerProfileEditModal";
import { OwnerAiAssistantModal } from "./components/OwnerAiAssistantModal";
import {
  OwnerAccountSwitcherModal,
  OwnerPropertyImagesModal,
  OwnerAddAccountModal,
  OwnerSupportModal,
  OwnerDeleteAccountModal,
  OwnerSettingsModal,
  OwnerLogoutModal,
} from "./components/OwnerAccountModals";
import { useOwnerAccount } from "./hooks/useOwnerAccount";
import { isValidImageUri } from "./hooks/ownerAccountUtils";

export function OwnerAccountScreen({ navigation: navProp, route }: any) {
  const insets = useSafeAreaInsets();
  const statusBarHeight = insets.top || (Platform.OS === "android" ? StatusBar.currentHeight || 24 : 44);

  const {
    navigation,
    isConnected,
    t,
    accounts,
    selectedAccount,
    loadAccounts,
    switchAccount,
    refreshing,
    onRefresh,
    editableOwner,
    profileImage,
    tenantsCount,
    scrollRef,
    scrollY,
    showProfileModal,
    setShowProfileModal,
    showPropertyImagesModal,
    setShowPropertyImagesModal,
    showSettingsModal,
    setShowSettingsModal,
    showLangModal,
    setShowLangModal,
    showAccountSwitcher,
    setShowAccountSwitcher,
    showAddAccountModal,
    setShowAddAccountModal,
    showSupportModal,
    setShowSupportModal,
    showDeleteAccountModal,
    setShowDeleteAccountModal,
    showLogoutModal,
    setShowLogoutModal,
    deletingAccount,
    pickImage,
    takePhoto,
    removePhoto,
    handleOpenSwitchAccount,
    handleConfirmLogout,
    handleDeleteAccount,
    fetchOwnerProfile,
    refreshBuildingData,
  } = useOwnerAccount({ navigation: navProp, route });

  if (isConnected === false && !editableOwner) {
    return <OfflineView />;
  }

  return (
    <View style={styles.container}>
      {/* Translucent status bar matching the purple gradient */}
      <FocusAwareStatusBar barStyle="light-content" translucent backgroundColor="transparent" />

      {/* Small status bar with purple background color (#6C2BD9) - appears ONLY after scrolling */}
      <Animated.View
        style={{
          position: "absolute",
          top: 0,
          left: 0,
          right: 0,
          height: statusBarHeight,
          backgroundColor: "#6C2BD9",
          zIndex: 1000,
          opacity: scrollY.interpolate({
            inputRange: [0, 20],
            outputRange: [0, 1],
            extrapolate: "clamp",
          }),
        }}
        pointerEvents="none"
      />

      {/* Top overscroll backdrop so dragging downward shows seamless purple (#6C2BD9) and never white */}
      <View
        style={{
          position: "absolute",
          top: -1000,
          left: 0,
          right: 0,
          height: 1400,
          backgroundColor: "#6C2BD9",
          zIndex: 0,
        }}
      />

      {/* Main Content ScrollView */}
      <Animated.ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        bounces={true}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#6C2BD9"]}
            progressViewOffset={statusBarHeight}
          />
        }
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })}
        scrollEventThrottle={16}
      >
        {/* Header Gradient with top padding matching statusBarHeight */}
        <OwnerAccountHeader
          editableOwner={editableOwner}
          profileImage={profileImage}
          onProfilePress={() => setShowProfileModal(true)}
          t={t}
          topInset={statusBarHeight}
        />

        {/* Lower Content Container with off-white background */}
        <View style={{ backgroundColor: "#F9FAFB", flex: 1, minHeight: 750, paddingTop: 4, paddingBottom: 76 + insets.bottom }}>
          {/* 1. General Details */}
          <OwnerGeneralDetailsSection
            t={t}
            editableOwner={editableOwner}
            navigation={navigation}
          />

          {/* 2. Property Details (Existing content + Active Property & Add Extra Property) */}
          <OwnerQuickActionsSection
            t={t}
            navigation={navigation}
            selectedAccount={selectedAccount}
            editableOwner={editableOwner}
            loadAccounts={loadAccounts}
            setShowPropertyImagesModal={setShowPropertyImagesModal}
            setShowAddAccountModal={setShowAddAccountModal}
          />

          {/* 3, 4 & 5. Account Actions (Tenant Details, Announcement, Requests & Settings Sheet) */}
          <OwnerAccountSettingsSection
            t={t}
            tenantsCount={tenantsCount}
            navigation={navigation}
            setShowSettingsModal={setShowSettingsModal}
          />
        </View>
      </Animated.ScrollView>

      {/* Settings Bottom Sheet Modal (Switch Account, Language, Support, Delete Account, Logout) */}
      <OwnerSettingsModal
        visible={showSettingsModal}
        onClose={() => setShowSettingsModal(false)}
        accountsCount={Array.isArray(accounts) ? accounts.length : 0}
        onOpenSwitchAccount={handleOpenSwitchAccount}
        onOpenLanguages={() => setShowLangModal(true)}
        onOpenSupport={() => setShowSupportModal(true)}
        onOpenDeleteAccount={() => setShowDeleteAccountModal(true)}
        onOpenLogout={() => setShowLogoutModal(true)}
        t={t}
      />

      {/* Account Switcher Bottom Sheet */}
      <OwnerAccountSwitcherModal
        visible={showAccountSwitcher}
        onClose={() => setShowAccountSwitcher(false)}
        accounts={accounts}
        selectedAccount={selectedAccount}
        switchAccount={switchAccount}
        onAccountSwitched={async () => {
          await loadAccounts(true);
          await fetchOwnerProfile();
          await refreshBuildingData();
          navigation.navigate("Home");
        }}
        editableOwner={editableOwner}
        navigation={navigation}
        setShowAddAccountModal={setShowAddAccountModal}
        t={t}
      />

      {/* Profile Settings Modal */}
      <OwnerProfileEditModal
        visible={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onTakePhoto={takePhoto}
        onPickImage={pickImage}
        onRemovePhoto={removePhoto}
        hasProfileImage={isValidImageUri(profileImage)}
        onEditProfileDetails={() => navigation.navigate("OwnerEditProfile")}
        t={t}
      />

      {/* Property Images Modal */}
      <OwnerPropertyImagesModal
        visible={showPropertyImagesModal}
        onClose={() => setShowPropertyImagesModal(false)}
        ownerPhone={editableOwner.phone}
        propertyCode={selectedAccount?.id}
        onImagesUpdated={onRefresh}
        t={t}
      />

      {/* Language Selection Modal */}
      <LanguageSelector visible={showLangModal} onClose={() => setShowLangModal(false)} />

      {/* Option-Based Chat Support FAB */}
      <OwnerAiAssistantModal
        onOpenSupport={() => navigation.navigate("SupportCenter", { userType: "owner" })}
        t={t}
      />

      {/* Add Extra Property Modal */}
      <OwnerAddAccountModal
        visible={showAddAccountModal}
        onClose={() => setShowAddAccountModal(false)}
        navigation={navigation}
        editableOwner={editableOwner}
        onPropertyLoggedIn={async () => {
          await loadAccounts(true);
          await fetchOwnerProfile();
          await refreshBuildingData();
        }}
        t={t}
      />

      {/* Support Modal */}
      <OwnerSupportModal
        visible={showSupportModal}
        onClose={() => setShowSupportModal(false)}
        onOpenChat={() => navigation.navigate("SupportCenter", { userType: "owner" })}
        t={t}
      />

      {/* Delete Account Confirmation Modal */}
      <OwnerDeleteAccountModal
        visible={showDeleteAccountModal}
        onClose={() => setShowDeleteAccountModal(false)}
        onConfirmDelete={handleDeleteAccount}
        deleting={deletingAccount}
        t={t}
      />

      {/* Logout Confirmation Modal */}
      <OwnerLogoutModal
        visible={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirmLogout={handleConfirmLogout}
        hasOtherAccounts={Array.isArray(accounts) && accounts.length > 1}
        activeAccountLabel={editableOwner?.propertyName || editableOwner?.name}
        t={t}
      />
    </View>
  );
}

export default OwnerAccountScreen;
