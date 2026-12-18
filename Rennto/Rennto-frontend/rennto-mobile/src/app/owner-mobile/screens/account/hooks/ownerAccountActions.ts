import type { Dispatch, SetStateAction } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
// eslint-disable-next-line import/no-unresolved
import BASE_URL, { fetchWithAuth } from "../../../../../config/Api";
import {
  upsertCurrentAccount,
  performOwnerAccountDeletion,
  isValidImageUri,
} from "./ownerAccountUtils";
import { offloadDataUriToCache, safeSetItem } from "../../../../../services/storage/asyncStorageSafe";

export interface EditableOwnerState {
  name: string;
  role: string;
  phone: string;
  propertyName: string;
  location: string;
  propertyImage: string | null;
  propertyImages?: string[];
}

export const DEFAULT_OWNER_STATE: EditableOwnerState = {
  name: "Owner",
  role: "Hostel Owner",
  phone: "",
  propertyName: "My Stay",
  location: "",
  propertyImage: null,
  propertyImages: [],
};

export function buildInitialOwnerState(selectedAccount: any): EditableOwnerState {
  const initialImg = selectedAccount?.property_image || null;
  return {
    name: selectedAccount?.owner_name || selectedAccount?.name || "Owner",
    role: "Hostel Owner",
    phone: selectedAccount?.phone || "",
    propertyName: selectedAccount?.property_name || "My Stay",
    location: selectedAccount?.location || "",
    propertyImage: initialImg,
    propertyImages: initialImg ? [initialImg] : [],
  };
}

export function buildSwitchedOwnerState(selectedAccount: any): EditableOwnerState {
  const pType = selectedAccount.property_type || selectedAccount.propertyType || "Hostel";
  const switchedImg = selectedAccount.property_image || null;
  return {
    name: selectedAccount.owner_name || selectedAccount.name || "Owner",
    role: `${pType.charAt(0).toUpperCase() + pType.slice(1)} Owner`,
    phone: selectedAccount.phone || "",
    propertyName: selectedAccount.property_name || selectedAccount.name || "My Stay",
    location: selectedAccount.location || selectedAccount.area || "",
    propertyImage: switchedImg,
    propertyImages: switchedImg ? [switchedImg] : [],
  };
}

export function deriveEditableOwner(
  rawEditableOwner: EditableOwnerState,
  selectedAccount: any
): EditableOwnerState {
  if (!selectedAccount) return rawEditableOwner;
  const pType = selectedAccount.property_type || selectedAccount.propertyType || "Hostel";
  const isExtraProperty = Boolean(
    selectedAccount.id && String(selectedAccount.id).startsWith("PRP-")
  );
  const resolvedPropImage =
    (isExtraProperty ? selectedAccount.property_image : undefined) ||
    rawEditableOwner.propertyImage ||
    selectedAccount.property_image ||
    null;
  const rawList = Array.isArray(rawEditableOwner.propertyImages)
    ? rawEditableOwner.propertyImages.filter((u) => typeof u === "string" && u.trim().length > 0)
    : [];
  const resolvedPropImages =
    rawList.length > 0 ? rawList : resolvedPropImage ? [resolvedPropImage] : [];
  return {
    ...rawEditableOwner,
    name:
      rawEditableOwner.name && rawEditableOwner.name !== "Owner"
        ? rawEditableOwner.name
        : selectedAccount.owner_name || selectedAccount.name || "Owner",
    role:
      isExtraProperty && selectedAccount.property_type
        ? `${pType.charAt(0).toUpperCase() + pType.slice(1)} Owner`
        : rawEditableOwner.role || `${pType.charAt(0).toUpperCase() + pType.slice(1)} Owner`,
    phone: selectedAccount.phone || rawEditableOwner.phone || "",
    propertyName:
      (isExtraProperty ? selectedAccount.property_name : undefined) ||
      rawEditableOwner.propertyName ||
      selectedAccount.property_name ||
      selectedAccount.name ||
      "My Stay",
    location:
      (isExtraProperty ? selectedAccount.location : undefined) ||
      rawEditableOwner.location ||
      selectedAccount.location ||
      selectedAccount.area ||
      "",
    propertyImage: resolvedPropImage,
    propertyImages: resolvedPropImages,
  };
}

export async function fetchAndSyncOwnerProfile(params: {
  getOwnerPhone: () => Promise<string>;
  selectedAccount: any;
  loadAccounts?: () => Promise<any> | void;
  setEditableOwner: Dispatch<SetStateAction<EditableOwnerState>>;
  setProfileImage: (uri: string | null) => void;
}): Promise<void> {
  const { getOwnerPhone, selectedAccount, loadAccounts, setEditableOwner, setProfileImage } = params;
  try {
    const ownerId = await getOwnerPhone();
    if (!ownerId) return;

    const activeSelectedId = await AsyncStorage.getItem("selectedAccountId");
    let activeAccount =
      selectedAccount && (!activeSelectedId || selectedAccount.id === activeSelectedId)
        ? selectedAccount
        : null;
    if (!activeAccount) {
      try {
        const rawAccs = await AsyncStorage.getItem("loggedInOwnerAccounts");
        const list = rawAccs ? JSON.parse(rawAccs) : [];
        if (Array.isArray(list)) {
          activeAccount =
            list.find((a: any) => a.id === activeSelectedId) ||
            list.find(
              (a: any) => String(a.phone || "").replace(/\D/g, "").slice(-10) === ownerId
            ) ||
            null;
        }
      } catch {}
    }

    const activeAccIdStr = String(activeAccount?.id || "").trim();
    const isUuidActiveId = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(activeAccIdStr);
    const propQuery = activeAccIdStr.startsWith("PRP-")
      ? `?property_code=${encodeURIComponent(activeAccIdStr)}`
      : isUuidActiveId
        ? `?property_id=${encodeURIComponent(activeAccIdStr)}`
        : "";
    const response = await fetchWithAuth(
      `${BASE_URL}/api/owner_data/${encodeURIComponent(ownerId)}/${propQuery}`
    ).catch(() => null);
    const latestPhone = (await AsyncStorage.getItem("ownerPhone"))?.replace(/\D/g, "").slice(-10);
    if (latestPhone && latestPhone !== ownerId) {
      return;
    }
    const data = await response?.json()?.catch(() => null);
    if (response && response.ok && data) {
      const propDetails = data.step2?.property_details || {};
      const pName =
        propDetails.property_name ||
        propDetails.hostelName ||
        propDetails.apartmentName ||
        propDetails.commercialName ||
        data.step1?.property_name;
      const pLoc =
        propDetails.location || propDetails.address || propDetails.area || data.step1?.area;
      const pType = data.property_type
        ? data.property_type.charAt(0).toUpperCase() + data.property_type.slice(1)
        : activeAccount?.property_type || "Hostel";
      const gallery: string[] = Array.isArray(propDetails.gallery_images)
        ? propDetails.gallery_images.filter((u: any) => typeof u === "string" && u.trim().length > 0)
        : [];
      const serverCover =
        typeof propDetails.cover_image === "string" && propDetails.cover_image.trim()
          ? propDetails.cover_image.trim()
          : "";
      const mergedPropertyImages = [
        ...(serverCover ? [serverCover] : []),
        ...gallery,
      ].filter((u, idx, arr) => arr.indexOf(u) === idx);
      const propImg =
        serverCover ||
        (gallery.length > 0 ? gallery[0] : null) ||
        activeAccount?.property_image ||
        null;

      const isSwitchedExtraProperty = Boolean(
        activeAccount?.id && String(activeAccount.id).startsWith("PRP-")
      );

      const serverPropCode = String(data.step1?.property_code || data.property_code || "").trim();
      const cacheScope = serverPropCode || activeAccIdStr || ownerId;

      setEditableOwner({
        name:
          data.step1?.name ||
          data.ownerName ||
          activeAccount?.owner_name ||
          activeAccount?.name ||
          "Owner",
        role:
          isSwitchedExtraProperty && activeAccount?.property_type
            ? `${activeAccount.property_type.charAt(0).toUpperCase() + activeAccount.property_type.slice(1)} Owner`
            : `${pType} Owner`,
        phone: data.step1?.phone || activeAccount?.phone || ownerId || "",
        propertyName:
          pName ||
          activeAccount?.property_name ||
          activeAccount?.name ||
          "My Stay",
        location:
          pLoc ||
          activeAccount?.location ||
          "",
        propertyImage:
          serverCover ||
          (gallery.length > 0 ? gallery[0] : null) ||
          activeAccount?.property_image ||
          propImg,
        propertyImages:
          mergedPropertyImages.length > 0
            ? mergedPropertyImages
            : propImg
            ? [propImg]
            : [],
      });

      if (mergedPropertyImages.length > 0) {
        const cachedImgs = (
          await Promise.all(
            mergedPropertyImages.map((u, idx) =>
              offloadDataUriToCache(u, `prop_upload_${cacheScope}_${idx}`)
            )
          )
        ).filter(Boolean);
        if (cachedImgs.length > 0) {
          const imgsJson = JSON.stringify(cachedImgs);
          if (serverPropCode) {
            await safeSetItem(
              `@owner_property_images_${ownerId}_${serverPropCode}`,
              imgsJson,
              { optional: true }
            );
          } else {
            await safeSetItem(`@owner_property_images_${ownerId}`, imgsJson, { optional: true });
          }
        }
      }

      const remoteImg = data.step1?.owner_img_field;
      if (isValidImageUri(remoteImg)) {
        const trimmedRemote = String(remoteImg).trim();
        const isHttpUrl = /^https?:\/\//i.test(trimmedRemote);
        const imgUrl = isHttpUrl ? `${trimmedRemote}?t=${new Date().getTime()}` : trimmedRemote;
        setProfileImage(imgUrl);
        const cachedProfileUri = await offloadDataUriToCache(imgUrl, `owner_${ownerId}`);
        if (cachedProfileUri) {
          await safeSetItem("@owner_profile_image", cachedProfileUri, { optional: true });
        }
      } else {
        const cached =
          (await AsyncStorage.getItem("@owner_profile_image")) ||
          (await AsyncStorage.getItem("ownerProfileImage"));
        if (isValidImageUri(cached)) {
          setProfileImage(cached);
        } else {
          setProfileImage(null);
        }
      }

      const cleanStepPhone = data.step1?.phone
        ? String(data.step1.phone).replace(/\D/g, "").slice(-10)
        : ownerId;
      await upsertCurrentAccount(
        activeAccount?.id || ownerId,
        data.step1?.name,
        data.step1?.owner_img_field,
        cleanStepPhone
      );
    } else if (response && (response.status === 401 || response.status === 403 || response.status === 404)) {
      await loadAccounts?.();
    } else {
      const regRaw =
        (await AsyncStorage.getItem(`@registered_property_data_${ownerId}`)) ||
        (await AsyncStorage.getItem("@registered_property_data"));
      const cachedImgsRaw =
        (activeAccount?.id
          ? await AsyncStorage.getItem(`@owner_property_images_${ownerId}_${activeAccount.id}`)
          : null) || (await AsyncStorage.getItem(`@owner_property_images_${ownerId}`));
      let cachedPropImages: string[] = [];
      if (cachedImgsRaw) {
        try {
          const parsedImgs = JSON.parse(cachedImgsRaw);
          if (Array.isArray(parsedImgs)) {
            cachedPropImages = parsedImgs.filter(
              (u) => typeof u === "string" && u.trim().length > 0
            );
          }
        } catch {}
      }
      if (regRaw) {
        try {
          const reg = JSON.parse(regRaw);
          const isExtra = Boolean(
            activeAccount?.id && String(activeAccount.id).startsWith("PRP-")
          );
          const sType =
            (isExtra ? activeAccount?.property_type : reg.stayType) ||
            activeAccount?.property_type ||
            "Hostel";
          const fallbackCover =
            (isExtra ? activeAccount?.property_image : reg.coverImage || reg.galleryImages?.[0]) ||
            activeAccount?.property_image ||
            cachedPropImages[0] ||
            null;
          const fallbackGallery =
            cachedPropImages.length > 0
              ? cachedPropImages
              : [
                  ...(fallbackCover ? [fallbackCover] : []),
                  ...(Array.isArray(reg.galleryImages) ? reg.galleryImages : []),
                ].filter((u, idx, arr) => typeof u === "string" && u.trim() && arr.indexOf(u) === idx);
          setEditableOwner((prev) => ({
            ...prev,
            name:
              activeAccount?.owner_name ||
              activeAccount?.name ||
              reg.ownerName ||
              prev.name ||
              "Owner",
            role: `${sType.charAt(0).toUpperCase() + sType.slice(1)} Owner`,
            phone: activeAccount?.phone || reg.ownerPhone || ownerId || prev.phone || "",
            propertyName:
              (isExtra ? activeAccount?.property_name : reg.propertyName) ||
              activeAccount?.property_name ||
              prev.propertyName ||
              "My Stay",
            location:
              (isExtra ? activeAccount?.location : reg.address || reg.location) ||
              activeAccount?.location ||
              prev.location ||
              "",
            propertyImage: fallbackCover || prev.propertyImage || null,
            propertyImages:
              fallbackGallery.length > 0
                ? fallbackGallery
                : prev.propertyImages || [],
          }));
        } catch {}
      } else if (cachedPropImages.length > 0) {
        setEditableOwner((prev) => ({
          ...prev,
          propertyImage: prev.propertyImage || cachedPropImages[0],
          propertyImages: cachedPropImages,
        }));
      }
    }
  } catch (e) {
    console.log("Fetch owner profile error:", e);
  }
}

export async function confirmOwnerLogoutAction(params: {
  logoutActiveAccount?: (resetBuildingData: () => void) => Promise<{ loggedOutAll?: boolean }>;
  resetBuildingData: () => void;
  navigation: any;
  fetchOwnerProfile: () => Promise<void>;
  refreshBuildingData: () => Promise<any> | void;
}): Promise<void> {
  const { logoutActiveAccount, resetBuildingData, navigation, fetchOwnerProfile, refreshBuildingData } =
    params;
  if (typeof logoutActiveAccount === "function") {
    const result = await logoutActiveAccount(resetBuildingData);
    if (result.loggedOutAll) {
      const rootNav = navigation?.getParent?.() || navigation;
      rootNav?.reset({
        index: 0,
        routes: [{ name: "RoleSelection", params: { skipSplash: true } }],
      });
      return;
    }
    await Promise.all([fetchOwnerProfile(), refreshBuildingData()]);
    return;
  }
  const rootNav = navigation?.getParent?.() || navigation;
  rootNav?.reset({
    index: 0,
    routes: [{ name: "RoleSelection", params: { skipSplash: true } }],
  });
}

export async function executeOwnerAccountDeletion(params: {
  checkReadOnly: () => boolean;
  getOwnerPhone: () => Promise<string | null>;
  fallbackPhone?: string;
  navigation: any;
  resetBuildingData: () => void;
  setShowDeleteAccountModal: (v: boolean) => void;
  setDeletingAccount: (v: boolean) => void;
  t?: (key: any) => string;
}): Promise<void> {
  const {
    checkReadOnly,
    getOwnerPhone,
    fallbackPhone,
    navigation,
    resetBuildingData,
    setShowDeleteAccountModal,
    setDeletingAccount,
    t,
  } = params;
  const tr = t || ((k: string) => k);

  if (checkReadOnly()) {
    setShowDeleteAccountModal(false);
    return;
  }

  try {
    setDeletingAccount(true);
    const phone = (await getOwnerPhone()) || fallbackPhone;
    setShowDeleteAccountModal(false);
    await performOwnerAccountDeletion({
      navigation,
      ownerPhone: phone,
      onResetBuildingData: resetBuildingData,
      t: tr,
    });
  } catch (e) {
    console.error("Delete owner account error:", e);
    Alert.alert(tr("error"), tr("unable_delete_owner_account"));
  } finally {
    setDeletingAccount(false);
  }
}
