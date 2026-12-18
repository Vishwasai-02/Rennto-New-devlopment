import { useState, useEffect } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
// eslint-disable-next-line import/no-unresolved
import BASE_URL, { fetchWithAuth } from "../../../../../config/Api";
import { BACKEND_URL } from "../../../../../config/app.config";
import { apiClient } from "../../../../../services/api/apiClient";
import { resolveOwnerPhone, upsertCurrentAccount, isValidImageUri } from "./ownerAccountUtils";
import { offloadDataUriToCache, safeSetItem } from "../../../../../services/storage/asyncStorageSafe";

interface UseOwnerProfileMediaProps {
  checkReadOnly: () => boolean;
  t: (key: string) => string;
  selectedAccount?: any;
  editableOwner: any;
  setEditableOwner: React.Dispatch<React.SetStateAction<any>>;
  onProfileUpdated?: () => void;
}

export function useOwnerProfileMedia({
  checkReadOnly,
  t,
  selectedAccount,
  editableOwner,
  setEditableOwner,
  onProfileUpdated,
}: UseOwnerProfileMediaProps) {
  const [profileImage, setProfileImage] = useState<string | null>(null);

  const accScope = String(selectedAccount?.id || "").trim();

  useEffect(() => {
    const loadCachedProfileImage = async () => {
      try {
        const isPropScoped = Boolean(
          accScope &&
            (accScope.startsWith("PRP-") ||
              /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(accScope))
        );
        const scoped = accScope
          ? await AsyncStorage.getItem(`@owner_profile_image_${accScope}`)
          : null;
        const cached = isPropScoped
          ? scoped || (isValidImageUri(selectedAccount?.profileImage) ? selectedAccount.profileImage : null)
          : scoped ||
            (await AsyncStorage.getItem("@owner_profile_image")) ||
            (await AsyncStorage.getItem("ownerProfileImage"));
        if (isValidImageUri(cached)) {
          setProfileImage(cached);
        } else {
          setProfileImage(null);
        }
      } catch (e) {}
    };
    loadCachedProfileImage();
  }, [accScope, selectedAccount?.profileImage]);

  const uploadProfileImage = async (uri: string) => {
    if (checkReadOnly()) return;

    setProfileImage(uri);
    setEditableOwner((prev: any) => ({ ...prev, profileImage: uri }));
    try {
      const safeUri = await offloadDataUriToCache(
        uri,
        accScope ? `owner_profile_${accScope}` : "owner_profile"
      );
      if (safeUri) {
        if (accScope) {
          await safeSetItem(`@owner_profile_image_${accScope}`, safeUri, { optional: true });
        } else {
          await safeSetItem("@owner_profile_image", safeUri, { optional: true });
          await safeSetItem("ownerProfileImage", safeUri, { optional: true });
        }
      }
    } catch (e) {}

    try {
      const ownerPhone = await resolveOwnerPhone(selectedAccount);
      upsertCurrentAccount(accScope || ownerPhone, editableOwner.name, uri, ownerPhone);

      const formData = new FormData();
      const filename = uri.split("/").pop() || "profile.jpg";
      const match = /\.(\w+)$/.exec(filename);
      const ext = match ? match[1].toLowerCase() : "jpg";
      const type = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

      formData.append("owner_img_field", {
        uri,
        name: filename,
        type,
      } as any);

      let response = await fetchWithAuth(
        `${BASE_URL}/api/owner_profile_update/${encodeURIComponent(ownerPhone)}/`,
        {
          method: "PUT",
          body: formData,
        },
        30000
      ).catch(() => null);

      if (response && response.status === 405) {
        response = await fetchWithAuth(
          `${BASE_URL}/api/owner_profile_update/${encodeURIComponent(ownerPhone)}/`,
          {
            method: "POST",
            body: formData,
          },
          30000
        ).catch(() => null);
      }

      if (response && response.ok) {
        onProfileUpdated?.();
      } else {
        console.warn("Profile upload response status:", response?.status);
      }
    } catch (error: any) {
      console.warn("Upload profile error:", error);
    }
  };

  const pickImage = async () => {
    try {
      const permissionResult = await ImagePicker.getMediaLibraryPermissionsAsync();
      let hasPermission = permissionResult.granted;
      if (!hasPermission) {
        const requestResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
        hasPermission = requestResult.granted;
      }

      if (!hasPermission) {
        Alert.alert(
          t("gallery_permission_required") || "Gallery Permission Required",
          t("gallery_permission_msg") ||
            "Please allow photo library access in your device settings to select a profile picture."
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        await uploadProfileImage(result.assets[0].uri);
      }
    } catch (err: any) {
      console.error("pickImage error:", err);
      Alert.alert(
        t("gallery_error") || "Gallery Error",
        err?.message || "Unable to open photo gallery."
      );
    }
  };

  const takePhoto = async () => {
    try {
      const permissionResult = await ImagePicker.getCameraPermissionsAsync();
      let hasPermission = permissionResult.granted;
      if (!hasPermission) {
        const requestResult = await ImagePicker.requestCameraPermissionsAsync();
        hasPermission = requestResult.granted;
      }

      if (!hasPermission) {
        Alert.alert(
          t("camera_permission_required") || "Camera Permission Required",
          t("camera_permission_msg") ||
            "Please allow camera access in your device settings to take a profile picture."
        );
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        await uploadProfileImage(result.assets[0].uri);
      }
    } catch (err: any) {
      console.error("takePhoto error:", err);
      Alert.alert(
        t("camera_error") || "Camera Error",
        err?.message || "Unable to open camera. If you are using an emulator, please select a photo from your gallery."
      );
    }
  };

  const removePhoto = async () => {
    if (checkReadOnly()) return;
    setProfileImage(null);
    setEditableOwner((prev: any) => ({ ...prev, profileImage: null }));
    try {
      await AsyncStorage.removeItem("@owner_profile_image");
      await AsyncStorage.removeItem("ownerProfileImage");
      const ownerPhone = await resolveOwnerPhone(selectedAccount);
      if (ownerPhone) {
        upsertCurrentAccount(ownerPhone, editableOwner.name, null, ownerPhone);
        const clearUrl = `${BACKEND_URL}/api/owner_profile_update/${encodeURIComponent(ownerPhone)}/`;
        const clearBody = { profile_image: "", image: "", owner_img_field: "" };
        try {
          await apiClient.put(clearUrl, clearBody, { timeout: 15000 });
        } catch (err: any) {
          if (err?.response?.status === 405) {
            await apiClient.post(clearUrl, clearBody, { timeout: 15000 });
          } else {
            throw err;
          }
        }
        onProfileUpdated?.();
      }
    } catch (e) {
      console.warn("Remove profile photo error:", e);
    }
  };

  return {
    profileImage,
    setProfileImage,
    uploadProfileImage,
    pickImage,
    takePhoto,
    removePhoto,
  };
}

