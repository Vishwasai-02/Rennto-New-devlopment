import { useRef, useState, useCallback, useContext, useMemo, useEffect } from "react";
import { Alert, Animated } from "react-native";
import { useFocusEffect, useNavigation, useRoute } from "@react-navigation/native";
import { useMaintenance } from "../../../../../context/MaintenanceContext";
import { OwnerAccountContext } from "../../../../../context/OwnerAccountContext";
import { useBuilding } from "../../../../../context/BuildingContext";
import { useLanguage } from "../../../../../utils/LanguageContext";
import { useNetwork } from "../../../../../hooks/useNetwork";
import { useOwnerAiAssistant } from "./useOwnerAiAssistant";
import {
  formatNumber,
  resolveOwnerPhone,
  isValidImageUri,
} from "./ownerAccountUtils";
import { useOwnerProfileMedia } from "./useOwnerProfileMedia";
import {
  EditableOwnerState,
  DEFAULT_OWNER_STATE,
  buildInitialOwnerState,
  buildSwitchedOwnerState,
  deriveEditableOwner,
  fetchAndSyncOwnerProfile,
  confirmOwnerLogoutAction,
  executeOwnerAccountDeletion,
} from "./ownerAccountActions";

export type { EditableOwnerState };
export {
  formatNumber,
  DEFAULT_OWNER_STATE,
  buildInitialOwnerState,
  buildSwitchedOwnerState,
  deriveEditableOwner,
  fetchAndSyncOwnerProfile,
  confirmOwnerLogoutAction,
  executeOwnerAccountDeletion,
};

export function useOwnerAccount({ navigation: navProp, route: routeProp }: any) {
  const navHook = useNavigation<any>();
  const navigation = navProp || navHook;
  const routeHook = useRoute<any>();
  const route = routeProp || routeHook;

  const { isConnected } = useNetwork();
  const { maintenanceMode } = useMaintenance();
  const isReadOnly = maintenanceMode === "READ_ONLY";

  const checkReadOnly = () => {
    if (isReadOnly) {
      Alert.alert(
        "Maintenance Mode",
        "This action is temporarily unavailable during scheduled maintenance. You can continue to browse other parts of the application."
      );
      return true;
    }
    return false;
  };

  const { t } = useLanguage();
  const { accounts, selectedAccount, loadAccounts, switchAccount, logoutActiveAccount } =
    (useContext(OwnerAccountContext) as any) || {};
  const { allTenants, refreshBuildingData, resetBuildingData } = useBuilding();

  const [refreshing, setRefreshing] = useState(false);

  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showPropertyImagesModal, setShowPropertyImagesModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showLangModal, setShowLangModal] = useState(false);
  const [showAccountSwitcher, setShowAccountSwitcher] = useState(false);
  const [showAddAccountModal, setShowAddAccountModal] = useState(false);
  const [showSupportModal, setShowSupportModal] = useState(false);
  const [showDeleteAccountModal, setShowDeleteAccountModal] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  const {
    showAiModal,
    setShowAiModal,
    aiMessages,
    aiInputText,
    setAiInputText,
    aiPan,
    aiPanResponder,
    handleSendAiMessage,
  } = useOwnerAiAssistant(t);

  const [rawEditableOwner, setEditableOwner] = useState<EditableOwnerState>(() =>
    buildInitialOwnerState(selectedAccount)
  );
  const scrollRef = useRef<any>(null);
  const [scrollY] = useState(() => new Animated.Value(0));

  const editableOwner = useMemo(
    () => deriveEditableOwner(rawEditableOwner, selectedAccount),
    [rawEditableOwner, selectedAccount]
  );

  const fetchOwnerProfileRef = useRef<() => Promise<void>>(async () => {});

  const {
    profileImage,
    setProfileImage,
    pickImage,
    takePhoto,
    removePhoto,
  } = useOwnerProfileMedia({
    checkReadOnly,
    t,
    selectedAccount,
    editableOwner,
    setEditableOwner,
    onProfileUpdated: () => fetchOwnerProfileRef.current(),
  });

  const selectedAccSyncKey = `${selectedAccount?.id || ""}_${selectedAccount?.phone || ""}`;
  const prevAccSyncKeyRef = useRef<string>("");
  useEffect(() => {
    if (!selectedAccount) {
      if (prevAccSyncKeyRef.current) {
        prevAccSyncKeyRef.current = "";
        setEditableOwner(DEFAULT_OWNER_STATE);
        setProfileImage(null);
      }
      return;
    }
    if (prevAccSyncKeyRef.current && prevAccSyncKeyRef.current !== selectedAccSyncKey) {
      setEditableOwner(buildSwitchedOwnerState(selectedAccount));
      setProfileImage(
        isValidImageUri(selectedAccount.profileImage) ? selectedAccount.profileImage : null
      );
      fetchOwnerProfileRef.current?.();
    }
    prevAccSyncKeyRef.current = selectedAccSyncKey;
  }, [selectedAccount, selectedAccSyncKey, setProfileImage]);

  const getOwnerPhone = useCallback(
    async () => resolveOwnerPhone(selectedAccount),
    [selectedAccount]
  );

  const fetchOwnerProfile = useCallback(
    () =>
      fetchAndSyncOwnerProfile({
        getOwnerPhone,
        selectedAccount,
        loadAccounts,
        setEditableOwner,
        setProfileImage,
      }),
    [getOwnerPhone, loadAccounts, selectedAccount, setProfileImage]
  );

  useEffect(() => {
    fetchOwnerProfileRef.current = fetchOwnerProfile;
  }, [fetchOwnerProfile]);

  const lastOpenAddModalRef = useRef<number | null>(null);
  const openAddExtraPropertyTs = route?.params?.openAddExtraProperty;

  useEffect(() => {
    if (
      typeof openAddExtraPropertyTs === "number" &&
      lastOpenAddModalRef.current !== openAddExtraPropertyTs
    ) {
      lastOpenAddModalRef.current = openAddExtraPropertyTs;
      Promise.resolve(loadAccounts?.()).finally(() => {
        setShowAddAccountModal(true);
        navigation?.setParams?.({ openAddExtraProperty: undefined });
      });
    }
  }, [openAddExtraPropertyTs, loadAccounts, navigation]);

  useFocusEffect(
    useCallback(() => {
      loadAccounts();
      fetchOwnerProfile();
      refreshBuildingData();
    }, [loadAccounts, fetchOwnerProfile, refreshBuildingData])
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([loadAccounts(true), fetchOwnerProfile(), refreshBuildingData()]);
    setRefreshing(false);
  }, [loadAccounts, fetchOwnerProfile, refreshBuildingData]);

  const handleOpenSwitchAccount = async () => {
    await loadAccounts(true);
    setShowAccountSwitcher(true);
  };

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const handleConfirmLogout = async () => {
    setShowLogoutModal(false);
    await confirmOwnerLogoutAction({
      logoutActiveAccount,
      resetBuildingData,
      navigation,
      fetchOwnerProfile,
      refreshBuildingData,
    });
  };

  const handleDeleteAccount = async () => {
    await executeOwnerAccountDeletion({
      checkReadOnly,
      getOwnerPhone,
      fallbackPhone: editableOwner.phone,
      navigation,
      resetBuildingData,
      setShowDeleteAccountModal,
      setDeletingAccount,
      t,
    });
  };

  return {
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
    tenantsCount: allTenants.length,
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
    showAiModal,
    setShowAiModal,
    aiMessages,
    aiInputText,
    setAiInputText,
    aiPan,
    aiPanResponder,
    pickImage,
    takePhoto,
    removePhoto,
    handleOpenSwitchAccount,
    handleLogout,
    handleConfirmLogout,
    handleDeleteAccount,
    handleSendAiMessage,
    fetchOwnerProfile,
    refreshBuildingData,
  };
}
