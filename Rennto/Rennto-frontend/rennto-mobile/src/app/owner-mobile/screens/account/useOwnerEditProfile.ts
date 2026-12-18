import { useState, useEffect } from "react";
import { Alert } from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as ImagePicker from "expo-image-picker";
import BASE_URL, { fetchWithAuth } from "../../../../config/Api";
import { useMaintenance } from "../../../../context/MaintenanceContext";
import { isValidImageUri } from "./hooks/ownerAccountUtils";
import { offloadDataUriToCache, safeSetItem } from "../../../../services/storage/asyncStorageSafe";
import { useLanguage } from "../../../../utils/LanguageContext";

export interface OwnerEditProfileData {
  name: string;
  property_name: string;
  area: string;
  image: string;
}

async function readOwnerPhoneWithFallback(): Promise<string> {
  let phone = (await AsyncStorage.getItem("ownerPhone")) || "";
  if (!phone) {
    const userRaw = await AsyncStorage.getItem("@owner_user");
    if (userRaw) {
      try {
        const u = JSON.parse(userRaw);
        phone = u.mobile || u.phone || "";
      } catch {}
    }
  }
  return phone;
}

export function useOwnerEditProfile(navigation: any) {
  const { t } = useLanguage();
  const { maintenanceMode } = useMaintenance();
  const isReadOnly = maintenanceMode === "READ_ONLY";
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const [imageLoading, setImageLoading] = useState(false);
  const [ownerData, setOwnerData] = useState<OwnerEditProfileData>({
    name: "",
    property_name: "",
    area: "",
    image: "",
  });

  useEffect(() => {
    fetchProfile();
  }, []);

  const fetchProfile = async () => {
    try {
      const localImage =
        (await AsyncStorage.getItem("@owner_profile_image")) ||
        (await AsyncStorage.getItem("ownerProfileImage"));
      const validLocalImage = isValidImageUri(localImage) ? localImage! : "";
      if (validLocalImage) {
        setOwnerData((prev) => ({ ...prev, image: validLocalImage }));
      }

      const phone = await readOwnerPhoneWithFallback();
      const url = phone.trim()
        ? `${BASE_URL}/api/owner_data/${encodeURIComponent(phone.trim().replace(/\D/g, '').slice(-10))}/`
        : `${BASE_URL}/api/owner_data/`;
      const response = await fetchWithAuth(url);
      const data = await response.json();
      if (response.ok && data?.step1) {
        const remoteImg = data.step1.owner_img_field;
        const validRemoteImg = isValidImageUri(remoteImg) ? String(remoteImg) : "";
        setOwnerData({
          name: data.step1.name || "",
          property_name: data.step1.property_name || "",
          area: data.step1.area || "",
          image: validRemoteImg || validLocalImage || "",
        });
        if (validRemoteImg) {
          const safeRemoteImg = await offloadDataUriToCache(validRemoteImg, "owner_profile");
          if (safeRemoteImg) {
            await safeSetItem("@owner_profile_image", safeRemoteImg, { optional: true });
          }
        }
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const uploadProfileImage = async (uri: string) => {
    // Immediate optimistic update
    setOwnerData((prev) => ({ ...prev, image: uri }));
    try {
      const safeUri = await offloadDataUriToCache(uri, "owner_profile");
      if (safeUri) {
        await safeSetItem("@owner_profile_image", safeUri, { optional: true });
        await safeSetItem("ownerProfileImage", safeUri, { optional: true });
      }
    } catch (e) {}

    setSaving(true);
    try {
      const phone = await readOwnerPhoneWithFallback();

      const formData = new FormData();
      const filename = uri.split("/").pop() || "profile.jpg";
      const match = /\.(\w+)$/.exec(filename);
      const ext = match ? match[1].toLowerCase() : "jpg";
      const type = ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg";

      formData.append("owner_img_field", {
        uri: uri,
        name: filename,
        type: type,
      } as any);

      // Support PUT with fallback to POST, with 30s timeout
      let response = await fetchWithAuth(
        `${BASE_URL}/api/owner_profile_update/${encodeURIComponent(phone.trim())}/`,
        {
          method: "PUT",
          body: formData,
        },
        30000
      ).catch(() => null);

      if (response && response.status === 405) {
        response = await fetchWithAuth(
          `${BASE_URL}/api/owner_profile_update/${encodeURIComponent(phone.trim())}/`,
          {
            method: "POST",
            body: formData,
          },
          30000
        ).catch(() => null);
      }

      if (response && response.ok) {
        // Picture updated successfully
      } else {
        console.warn("Upload response status:", response?.status);
      }
    } catch (error: any) {
      console.error("Upload error:", error);
    } finally {
      setSaving(false);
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
          t("gallery_permission_required"),
          t("allow_photo_library_msg")
        );
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!result.canceled && result.assets?.[0]?.uri) {
        await uploadProfileImage(result.assets[0].uri);
      }
    } catch (error: any) {
      console.error("Pick image error:", error);
      Alert.alert(t("gallery_error_title"), error?.message || t("unable_open_gallery"));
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
          t("camera_permission_required"),
          t("allow_camera_access_profile")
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
    } catch (error: any) {
      console.error("Take photo error:", error);
      Alert.alert(
        t("camera_error_title"),
        error?.message || t("unable_open_camera_emulator")
      );
    }
  };

  const showImageOptions = () => {
    Alert.alert(
      t("profile_photo_title"),
      t("choose_option_profile_photo"),
      [
        { text: t("take_photo"), onPress: takePhoto },
        { text: t("choose_from_gallery"), onPress: pickImage },
        { text: t("cancel"), style: "cancel" },
      ]
    );
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const phone = await AsyncStorage.getItem("ownerPhone");
      if (!phone) {
        Alert.alert(t("error"), t("phone_not_found_err"));
        setSaving(false);
        return;
      }

      const formData = new FormData();
      formData.append("name", ownerData.name);
      formData.append("property_name", ownerData.property_name);
      formData.append("area", ownerData.area);
      // We do not append phone since it shouldn't be updated

      const response = await fetchWithAuth(`${BASE_URL}/api/owner_profile_update/${encodeURIComponent(phone.trim())}/`, {
        method: 'PUT',
        body: formData
      });

      if (response.ok) {
        navigation.goBack();
      } else {
        const errorText = await response.text();
        console.error("Profile update failed:", errorText);
        Alert.alert(t("error"), t("failed_update_profile"));
      }
    } catch (error) {
      console.error(error);
      Alert.alert(t("error"), t("something_went_wrong"));
    } finally {
      setSaving(false);
    }
  };

  return {
    isReadOnly,
    loading,
    saving,
    isScrolled,
    setIsScrolled,
    imageLoading,
    setImageLoading,
    ownerData,
    setOwnerData,
    showImageOptions,
    handleSave,
  };
}
