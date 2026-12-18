import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import BASE_URL, { fetchWithAuth } from "../../../../../../config/Api";
import { mockAuthService } from "../../../../../../services/auth/mockAuthService";
import { OwnerAccount } from "../../../../../../context/OwnerAccountContext";
import { normalizeOwnerPhone, purgeOwnerAccountLocalData } from "../../../../../../context/ownerAccountSync";
import { fetchLiveOwnerPropertiesForPhone } from "../../../../../../context/ownerAccountMapper";
import { getLocalFloorsKey, LOCAL_FLOORS_KEY } from "../../../../../../context/building/buildingUtils";
import {
  compactOwnerAccountsForStorage,
  compactPropertyCachePayload,
  offloadDataUriToCache,
  safeSetItem,
  sanitizeFloorsForStorage,
} from "../../../../../../services/storage/asyncStorageSafe";
import { tokenStorage } from "../../../../../../services/storage/tokenStorage";

export interface OwnerAccountSnapshotResult {
  prevPhone: string;
  prevOwnerName: string;
  prevRawAccs: string | null;
  prevAccountSnapshot: OwnerAccount | null;
}

export const cleanPhoneNumber = (raw: unknown): string =>
  String(raw || "").replace(/\D/g, "").slice(-10);

export async function snapshotActiveOwnerAccount(
  editableOwner: any
): Promise<OwnerAccountSnapshotResult> {
  // Snapshot the currently active account & JWT BEFORE verifyOtp overwrites owner keys
  const rawPrevPhone = (await AsyncStorage.getItem("ownerPhone")) || editableOwner?.phone || "";
  const prevPhone = cleanPhoneNumber(rawPrevPhone);
  const prevSelectedId = await AsyncStorage.getItem("selectedAccountId");
  const prevOwnerName = (await AsyncStorage.getItem("ownerName")) || editableOwner?.name || "Owner";
  const prevAvatar =
    (await AsyncStorage.getItem("@owner_profile_image")) ||
    (await AsyncStorage.getItem("ownerProfileImage")) ||
    null;
  const prevRawAccs = await AsyncStorage.getItem("loggedInOwnerAccounts");
  const prevRegRaw =
    (prevPhone ? await AsyncStorage.getItem(`@registered_property_data_${prevPhone}`) : null) ||
    (await AsyncStorage.getItem("@registered_property_data"));

  let prevAccountSnapshot: OwnerAccount | null = null;
  if (prevPhone) {
    let prevReg: any = null;
    if (prevRegRaw) {
      try {
        prevReg = JSON.parse(prevRegRaw);
      } catch {}
    }
    const prevPropImg = await offloadDataUriToCache(
      editableOwner?.propertyImage || prevReg?.coverImage || prevReg?.galleryImages?.[0] || "",
      `prop_${prevPhone}`
    );
    prevAccountSnapshot = {
      id: prevSelectedId || prevReg?.propertyCode || prevReg?.id || `owner_${prevPhone}`,
      phone: prevPhone,
      name: prevReg?.ownerName || prevOwnerName,
      owner_name: prevReg?.ownerName || prevOwnerName,
      property_name:
        prevReg?.propertyName || editableOwner?.propertyName || `${prevOwnerName}'s Stay`,
      location: prevReg?.address || prevReg?.location || editableOwner?.location || "",
      property_type: prevReg?.stayType || "Hostel",
      property_image: prevPropImg || undefined,
      profileImage: prevAvatar || null,
      status: "active",
    };
    await tokenStorage.snapshotOwnerTokensForPhone(prevPhone);
  }

  return { prevPhone, prevOwnerName, prevRawAccs, prevAccountSnapshot };
}

async function syncFallbackLocalFloors(cleanPhone: string): Promise<void> {
  const existingLocal = await AsyncStorage.getItem(getLocalFloorsKey(cleanPhone));
  if (existingLocal) {
    await safeSetItem(LOCAL_FLOORS_KEY, existingLocal, { optional: true });
  } else {
    await AsyncStorage.removeItem(LOCAL_FLOORS_KEY).catch(() => {});
  }
}

async function handleUnregisteredOwnerAccount(params: {
  cleanPhone: string;
  prevPhone: string;
  prevOwnerName: string;
  verifyRes: any;
  editableOwner: any;
  navigation: any;
  onCloseModal: () => void;
  setIsLoading: (loading: boolean) => void;
  t?: (key: any, params?: Record<string, string | number>) => string;
}): Promise<void> {
  const {
    cleanPhone,
    prevPhone,
    prevOwnerName,
    verifyRes,
    editableOwner,
    navigation,
    onCloseModal,
    setIsLoading,
    t,
  } = params;
  const tr = t || ((k: string, _p?: any) => k);

  await purgeOwnerAccountLocalData({ phones: [cleanPhone] });
  try {
    const rawAccList = await AsyncStorage.getItem("loggedInOwnerAccounts");
    if (rawAccList) {
      const parsedAccList = JSON.parse(rawAccList);
      if (Array.isArray(parsedAccList)) {
        const filtered = parsedAccList.filter(
          (a: any) => normalizeOwnerPhone(a?.phone || a?.id) !== cleanPhone
        );
        await safeSetItem("loggedInOwnerAccounts", JSON.stringify(filtered), { optional: true });
      }
    }
  } catch {}
  if (prevPhone && prevPhone !== cleanPhone) {
    await tokenStorage.activateOwnerTokensForPhone(prevPhone);
    await safeSetItem("ownerPhone", prevPhone);
    await safeSetItem("userPhone", prevPhone);
    await safeSetItem("ownerName", prevOwnerName);
    await safeSetItem(
      "@owner_user",
      JSON.stringify({ mobile: prevPhone, phone: prevPhone, role: "owner", name: prevOwnerName })
    );
  }
  setIsLoading(false);
  Alert.alert(
    tr("property_not_found_title"),
    tr("no_registered_property_msg", { phone: cleanPhone }),
    [
      { text: tr("cancel"), style: "cancel" },
      {
        text: tr("register_now"),
        onPress: () => {
          onCloseModal();
          setTimeout(() => {
            navigation.navigate("OwnerRegistration", {
              initialStep: 1,
              phone: cleanPhone,
              name: verifyRes.user?.name || verifyRes.user?.fullName || editableOwner?.name,
              isAddingAccount: true,
            });
          }, 250);
        },
      },
    ]
  );
}

async function persistVerifiedOwnerSession(params: {
  cleanPhone: string;
  backendOwnerData: any;
  verifyRes: any;
  prevRawAccs: string | null;
  prevAccountSnapshot: OwnerAccount | null;
}): Promise<{ propName: string; updatedAccList: OwnerAccount[] }> {
  const { cleanPhone, backendOwnerData, verifyRes, prevRawAccs, prevAccountSnapshot } = params;

  const step1 = backendOwnerData?.step1 || {};
  const step2 = backendOwnerData?.step2?.property_details || {};
  const ownerName =
    step1.name ||
    backendOwnerData?.ownerName ||
    backendOwnerData?.owner_name ||
    verifyRes.user?.name ||
    verifyRes.user?.fullName ||
    "Owner";
  const propName =
    step2.property_name ||
    step1.property_name ||
    backendOwnerData?.propertyName ||
    backendOwnerData?.property_name ||
    `${ownerName}'s Stay`;
  const location =
    step2.location ||
    step1.area ||
    backendOwnerData?.location ||
    backendOwnerData?.address ||
    "";
  const propType =
    backendOwnerData?.property_type ||
    (backendOwnerData?.stayType ? String(backendOwnerData.stayType) : "Hostel");
  const rawPropImg =
    step2.cover_image ||
    (step2.gallery_images && step2.gallery_images[0]) ||
    backendOwnerData?.cover_image ||
    null;
  const propImg = rawPropImg
    ? (await offloadDataUriToCache(rawPropImg, `prop_${cleanPhone}`)) || undefined
    : undefined;
  const propId =
    backendOwnerData?.property_code ||
    step1.property_code ||
    `owner_${cleanPhone}`;

  await mockAuthService.saveSession(
    {
      phone: cleanPhone,
      fullName: ownerName,
      role: "owner",
      registeredAt: new Date().toISOString(),
    },
    "owner"
  );
  await safeSetItem("ownerPhone", cleanPhone);
  await safeSetItem("userPhone", cleanPhone);
  await safeSetItem("ownerName", ownerName);
  await safeSetItem(
    "@owner_user",
    JSON.stringify({ mobile: cleanPhone, phone: cleanPhone, role: "owner", name: ownerName })
  );

  if (backendOwnerData) {
    const compactCache = await compactPropertyCachePayload(backendOwnerData, cleanPhone);
    const compactCacheJson = JSON.stringify(compactCache);
    await safeSetItem(`@registered_property_data_${cleanPhone}`, compactCacheJson, { optional: true });
    if (String(propId).startsWith("PRP-")) {
      await safeSetItem(`@registered_property_data_${propId}`, compactCacheJson, { optional: true });
    }
    await safeSetItem("@registered_property_data", compactCacheJson, { optional: true });
    if (Array.isArray(backendOwnerData.floors) && backendOwnerData.floors.length > 0) {
      const compactFloors = await sanitizeFloorsForStorage(backendOwnerData.floors, cleanPhone);
      const compactFloorsJson = JSON.stringify(compactFloors);
      await safeSetItem(getLocalFloorsKey(cleanPhone), compactFloorsJson, { optional: true });
      if (String(propId).startsWith("PRP-")) {
        await safeSetItem(`@local_floors_data_${propId}`, compactFloorsJson, { optional: true });
      }
      await safeSetItem(LOCAL_FLOORS_KEY, compactFloorsJson, { optional: true });
    } else {
      await syncFallbackLocalFloors(cleanPhone);
    }
  } else {
    const minimalCacheJson = JSON.stringify({
      propertyCode: propId,
      propertyName: propName,
      ownerName,
      ownerPhone: cleanPhone,
      address: location,
      stayType: propType,
    });
    await safeSetItem(`@registered_property_data_${cleanPhone}`, minimalCacheJson, { optional: true });
    await safeSetItem("@registered_property_data", minimalCacheJson, { optional: true });
    await syncFallbackLocalFloors(cleanPhone);
  }

  let cachedAvatar = "";
  if (step1.owner_img_field) {
    cachedAvatar = await offloadDataUriToCache(step1.owner_img_field, `owner_${cleanPhone}`);
    if (cachedAvatar) {
      await safeSetItem("@owner_profile_image", cachedAvatar, { optional: true });
      await safeSetItem("ownerProfileImage", cachedAvatar, { optional: true });
    }
  }
  if (!cachedAvatar) {
    await AsyncStorage.multiRemove(["@owner_profile_image", "ownerProfileImage"]).catch(() => {});
  }

  const newAccountEntry: OwnerAccount = {
    id: propId,
    phone: cleanPhone,
    name: ownerName,
    owner_name: ownerName,
    property_name: propName,
    location,
    property_type: propType,
    property_image: propImg,
    profileImage: cachedAvatar || null,
    status: "active",
    lastLogin: new Date().toISOString(),
  };

  const rawAccs = prevRawAccs ?? (await AsyncStorage.getItem("loggedInOwnerAccounts"));
  let accList: OwnerAccount[] = rawAccs ? JSON.parse(rawAccs) : [];
  if (!Array.isArray(accList)) accList = [];
  if (
    prevAccountSnapshot &&
    !accList.some(
      (a) =>
        a.id === prevAccountSnapshot.id ||
        (a.phone && cleanPhoneNumber(a.phone) === prevAccountSnapshot.phone)
    )
  ) {
    accList.push(prevAccountSnapshot);
  }

  const extraServerAccounts: OwnerAccount[] = [];
  try {
    const propsRes = await fetchLiveOwnerPropertiesForPhone(cleanPhone);
    if (propsRes.status === "ok" && Array.isArray(propsRes.properties)) {
      for (const sp of propsRes.properties) {
        const spCode = sp?.propertyCode ? String(sp.propertyCode) : "";
        const spId = sp?.id ? String(sp.id) : "";
        const entryId = spCode || spId;
        if (!entryId || entryId === newAccountEntry.id) continue;
        const spImg =
          sp?.coverImage ||
          (Array.isArray(sp?.galleryImages) ? sp.galleryImages[0] : undefined) ||
          undefined;
        const rawStatus = String(sp?.status || "ACTIVE").toUpperCase();
        const mappedStatus =
          rawStatus === "SUSPENDED" || rawStatus === "REJECTED"
            ? "suspend"
            : rawStatus === "PENDING" || rawStatus === "UNDER_REVIEW" || rawStatus === "DRAFT"
              ? "pending"
              : "active";
        extraServerAccounts.push({
          id: entryId,
          phone: cleanPhone,
          name: ownerName,
          owner_name: ownerName,
          property_name: sp?.name || `${ownerName}'s Stay`,
          location: sp?.locationName || sp?.city || "",
          property_type: sp?.stayType || sp?.propertyType || propType,
          property_image: typeof spImg === "string" && !spImg.startsWith("data:image") ? spImg : undefined,
          profileImage: cachedAvatar || null,
          status: mappedStatus,
          lastLogin: new Date().toISOString(),
        });
      }
    }
  } catch {}

  const filteredExisting = accList.filter((a: any) => {
    if (a.id === newAccountEntry.id) return false;
    if (extraServerAccounts.some((ea) => ea.id === a.id)) return false;
    const aPhone = cleanPhoneNumber(a.phone);
    if (aPhone !== cleanPhone) return true;
    return (
      String(a.id).startsWith("PRP-") &&
      String(newAccountEntry.id).startsWith("PRP-")
    );
  });

  const updatedAccList = await compactOwnerAccountsForStorage([
    newAccountEntry,
    ...extraServerAccounts,
    ...filteredExisting,
  ]);
  await safeSetItem("loggedInOwnerAccounts", JSON.stringify(updatedAccList));
  await safeSetItem("selectedAccountId", newAccountEntry.id);

  return { propName, updatedAccList };
}

export async function verifyAndLoginOwnerAccount(params: {
  cleanPhone: string;
  enteredOtp: string;
  editableOwner: any;
  navigation: any;
  onCloseModal: () => void;
  onPropertyLoggedIn?: () => Promise<void>;
  setIsLoading: (loading: boolean) => void;
  t?: (key: any, params?: Record<string, string | number>) => string;
}): Promise<void> {
  const {
    cleanPhone,
    enteredOtp,
    editableOwner,
    navigation,
    onCloseModal,
    onPropertyLoggedIn,
    setIsLoading,
    t,
  } = params;
  const tr = t || ((k: string, _p?: any) => k);

  const { prevPhone, prevOwnerName, prevRawAccs, prevAccountSnapshot } =
    await snapshotActiveOwnerAccount(editableOwner);

  const verifyRes = await mockAuthService.verifyOtp(cleanPhone, enteredOtp, "owner");
  if (!verifyRes.success) {
    Alert.alert(tr("verification_failed"), verifyRes.error || tr("invalid_verification_code"));
    setIsLoading(false);
    return;
  }

  let isRegistered = Boolean(verifyRes.isOwnerRegistered);
  if (!isRegistered && verifyRes.isOwnerRegistered === undefined) {
    isRegistered = await mockAuthService.isUserRegistered("owner", cleanPhone);
  }

  let backendOwnerData: any = null;
  if (isRegistered) {
    try {
      const ownerRes = await fetchWithAuth(
        `${BASE_URL}/api/owner_data/${encodeURIComponent(cleanPhone)}/`
      ).catch(() => null);
      if (ownerRes && ownerRes.ok) {
        backendOwnerData = await ownerRes.json().catch(() => null);
      }
    } catch {}
  }

  if (!isRegistered) {
    await handleUnregisteredOwnerAccount({
      cleanPhone,
      prevPhone,
      prevOwnerName,
      verifyRes,
      editableOwner,
      navigation,
      onCloseModal,
      setIsLoading,
      t,
    });
    return;
  }

  const { propName, updatedAccList } = await persistVerifiedOwnerSession({
    cleanPhone,
    backendOwnerData,
    verifyRes,
    prevRawAccs,
    prevAccountSnapshot,
  });

  if (onPropertyLoggedIn) {
    await onPropertyLoggedIn();
  }

  setIsLoading(false);
  onCloseModal();
  Alert.alert(
    tr("property_logged_in_title"),
    updatedAccList.length > 1
      ? tr("logged_into_multi_property_msg", { property: propName })
      : tr("logged_into_property_success", { property: propName }),
    [{ text: tr("ok") }]
  );
}
