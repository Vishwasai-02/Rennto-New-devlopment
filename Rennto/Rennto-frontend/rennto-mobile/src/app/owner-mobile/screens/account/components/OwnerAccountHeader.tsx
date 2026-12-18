import React, { useState } from "react";
import { View, Text, TouchableOpacity, Image, Platform } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Ionicons } from "@expo/vector-icons";
import styles from "../OwnerAccountScreen.styles";
import { isValidImageUri } from "../hooks/ownerAccountUtils";

interface OwnerAccountHeaderProps {
  editableOwner: any;
  profileImage: string | null;
  onProfilePress: () => void;
  t: (key: string) => string;
  topInset?: number;
}

export const OwnerAccountHeader: React.FC<OwnerAccountHeaderProps> = ({
  editableOwner,
  profileImage,
  onProfilePress,
  t,
  topInset = 0,
}) => {
  const topPadding = topInset + (Platform.OS === "ios" ? 12 : 8);
  const [failedUri, setFailedUri] = useState<string | null>(null);

  const showProfileImage = isValidImageUri(profileImage) && failedUri !== profileImage;

  return (
    <LinearGradient
      colors={["#6C2BD9", "#7C3AED", "#8B5CF6"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={[styles.headerGradient, { paddingTop: topPadding }]}
    >
      <View style={styles.headerTopRow} />

      <View style={styles.profileCardContainer}>
        <TouchableOpacity style={styles.profileImageWrapper} onPress={onProfilePress}>
          {showProfileImage ? (
            <Image
              source={{ uri: profileImage! }}
              style={styles.profileImage}
              onError={() => setFailedUri(profileImage ?? null)}
            />
          ) : (
            <View style={[styles.profileImagePlaceholder, styles.profileImagePlaceholderLight]}>
              <Ionicons name="person" size={46} color="rgba(255, 255, 255, 0.92)" />
            </View>
          )}
          <View style={styles.profileImageEditBtn}>
            <Ionicons name="camera" size={18} color="white" />
          </View>
        </TouchableOpacity>
        <View style={styles.nameContainer}>
          <Text style={[styles.profileName, styles.profileNameWhite]}>
            {(editableOwner?.name || t("owner_role")).replace(/_/g, " ")}
          </Text>
        </View>
        <Text style={[styles.profileRole, styles.profileRoleWhite]}>
          {(editableOwner?.role === "Hostel Owner"
            ? t("hostel_owner")
            : editableOwner?.role === "Apartment Owner"
            ? t("apartment_owner")
            : editableOwner?.role === "Commercial Owner"
            ? t("commercial_owner")
            : t(editableOwner?.role) || editableOwner?.role || t("property_owner_label")
          ).replace(/_/g, " ")}
        </Text>
      </View>
    </LinearGradient>
  );
};

export default OwnerAccountHeader;
