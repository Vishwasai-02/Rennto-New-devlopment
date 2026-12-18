import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { apiClient } from "../../../../../services/api/apiClient";
import { tokenStorage } from "../../../../../services/storage/tokenStorage";
import { getLocalFloorsKey, BLOCKED_TENANTS_KEY, LOCAL_FLOORS_KEY } from "../../../../../context/building/buildingUtils";
import {
  normalizeOwnerPhone,
  purgeOwnerAccountLocalData,
  revokeOwnerRefreshToken,
} from "../../../../../context/ownerAccountSync";
import {
  compactOwnerAccountsForStorage,
  offloadDataUriToCache,
  safeSetItem,
} from "../../../../../services/storage/asyncStorageSafe";

export const isValidImageUri = (uri?: string | null): boolean => {
  if (!uri || typeof uri !== "string") return false;
  return /^(https?:\/\/|file:\/\/|content:\/\/|data:image\/|\/)/i.test(uri.trim());
};

export const formatNumber = (num: number) => {
  if (num >= 10000000) return `${(num / 10000000).toFixed(2)}Cr`;
  if (num >= 100000) return `${(num / 100000).toFixed(2)}L`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return (num || 0).toLocaleString();
};

export const resolveOwnerPhone = async (selectedAccount?: any): Promise<string> => {
  const selectedId = await AsyncStorage.getItem("selectedAccountId");
  if (
    selectedAccount?.phone &&
    selectedAccount.phone.trim() &&
    (!selectedId || selectedAccount.id === selectedId)
  ) {
    return selectedAccount.phone.trim().replace(/\D/g, '').slice(-10);
  }
  const storedPhone = await AsyncStorage.getItem("ownerPhone");
  if (storedPhone && storedPhone.trim()) {
    return storedPhone.trim().replace(/\D/g, '').slice(-10);
  }
  const userRaw = await AsyncStorage.getItem("@owner_user");
  if (userRaw) {
    try {
      const u = JSON.parse(userRaw);
      const p = u.mobile || u.phone || u.mobile_number;
      if (p) return String(p).replace(/\D/g, '').slice(-10);
    } catch {}
  }
  if (selectedId && /^\d+$/.test(selectedId.trim())) {
    return selectedId.trim().replace(/\D/g, '').slice(-10);
  }
  return "";
};

export const upsertCurrentAccount = async (
  phoneOrId: string,
  name: string,
  profileImg: string | null,
  actualPhone?: string
) => {
  try {
    const cleanTargetPhone = (actualPhone || (/^\d{7,}$/.test(phoneOrId.replace(/\D/g, '')) ? phoneOrId : ''))
      .replace(/\D/g, '')
      .slice(-10);
    const raw = await AsyncStorage.getItem("loggedInOwnerAccounts");
    const accs = raw ? JSON.parse(raw) : [];
    const isPropScopedId =
      String(phoneOrId || "").startsWith("PRP-") ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(String(phoneOrId || ""));
    const existingIndex = Array.isArray(accs)
      ? accs.findIndex((a: any) => {
          if (a.id === phoneOrId) return true;
          if (isPropScopedId) return false;
          return Boolean(
            cleanTargetPhone &&
              String(a.phone || "").replace(/\D/g, "").slice(-10) === cleanTargetPhone
          );
        })
      : -1;
    const safeProfileImg = profileImg
      ? (await offloadDataUriToCache(
          profileImg,
          `owner_${isPropScopedId ? phoneOrId : cleanTargetPhone || phoneOrId}`
        )) || null
      : null;
    const accountData = {
      id: phoneOrId,
      phone: cleanTargetPhone || actualPhone || phoneOrId,
      name: name || "Owner",
      owner_name: name || "Owner",
      profileImage: safeProfileImg,
      lastLogin: new Date().toISOString(),
    };
    if (existingIndex >= 0) {
      accs[existingIndex] = {
        ...accs[existingIndex],
        ...accountData,
        id: accs[existingIndex].id || accountData.id,
      };
    } else if (Array.isArray(accs)) {
      accs.unshift(accountData);
    }
    const compacted = await compactOwnerAccountsForStorage(Array.isArray(accs) ? accs : [accountData]);
    await safeSetItem("loggedInOwnerAccounts", JSON.stringify(compacted), { optional: true });
  } catch (e) {
    console.log("Upsert account error:", e);
  }
};

export const performOwnerLogout = async (
  navigation: any,
  onResetBuildingData?: () => void
) => {
  try {
    onResetBuildingData?.();
    const rawAccs = await AsyncStorage.getItem("loggedInOwnerAccounts");
    const accs = rawAccs ? JSON.parse(rawAccs) : [];
    const currentPhone = await AsyncStorage.getItem("ownerPhone");
    const phones = [
      ...(Array.isArray(accs) ? accs.map((a: any) => normalizeOwnerPhone(a?.phone)) : []),
      normalizeOwnerPhone(currentPhone),
    ].filter(Boolean);
    const accountIds = Array.isArray(accs)
      ? accs.map((a: any) => String(a?.id || "")).filter(Boolean)
      : [];

    if (currentPhone) {
      revokeOwnerRefreshToken(currentPhone).catch(() => {});
    }
    await purgeOwnerAccountLocalData({
      phones,
      accountIds,
      clearActiveSession: true,
      clearAccountsList: true,
    });
    const rootNav = navigation?.getParent?.() || navigation;
    rootNav?.reset({
      index: 0,
      routes: [{ name: "RoleSelection", params: { skipSplash: true } }],
    });
  } catch (logoutErr) {
    console.error("Logout error:", logoutErr);
  }
};

export const promptOwnerLogout = (
  navigation: any,
  t: (k: string) => string,
  onResetBuildingData?: () => void
) => {
  Alert.alert(
    t("logout") || "Logout",
    t("logout_confirm") || "Are you sure you want to logout?",
    [
      { text: t("cancel") || "Cancel", style: "cancel" },
      {
        text: t("logout") || "Logout",
        onPress: () => performOwnerLogout(navigation, onResetBuildingData),
      },
    ]
  );
};

export const performOwnerAccountDeletion = async ({
  navigation,
  ownerPhone,
  onResetBuildingData,
  t,
}: {
  navigation: any;
  ownerPhone?: string;
  onResetBuildingData?: () => void;
  t?: (k: any) => string;
}) => {
  const tr = t || ((k: string) => k);
  const cleanPhone = (ownerPhone || "").replace(/\D/g, "").slice(-10);

  // Permanently delete account & all associated data on backend for authenticated users
  const token = await tokenStorage.getAccessToken('OWNER');
  if (token) {
    await apiClient.delete('/users/me/');
  }

  onResetBuildingData?.();
  await purgeOwnerAccountLocalData({
    phones: cleanPhone ? [cleanPhone] : [],
    clearActiveSession: true,
    clearAccountsList: true,
  });
  await tokenStorage.clearActiveOwnerSessionTokens();

  const keysToRemove = [
    "userToken",
    "userRole",
    "loggedInOwnerAccounts",
    "selectedAccountId",
    "ownerPhone",
    "userPhone",
    "ownerName",
    "@owner_token",
    "@owner_user",
    "@token",
    "@user",
    "@registered_property_data",
    LOCAL_FLOORS_KEY,
    BLOCKED_TENANTS_KEY,
    "@owner_profile_image",
    "ownerProfileImage",
    "@rennto:current_auth_session",
    "@rennto_owner_announcements",
    "@owner_property_images",
  ];

  if (cleanPhone) {
    keysToRemove.push(
      getLocalFloorsKey(cleanPhone),
      `@registered_property_data_${cleanPhone}`,
      `@rennto_owner_announcements_${cleanPhone}`,
      `@owner_property_images_${cleanPhone}`
    );
  }

  await AsyncStorage.multiRemove(keysToRemove);

  Alert.alert(tr("account_deleted_title"), tr("owner_account_data_removed_msg"));
  const rootNav = navigation?.getParent?.() || navigation;
  rootNav?.reset({
    index: 0,
    routes: [{ name: "RoleSelection", params: { skipSplash: true } }],
  });
};

