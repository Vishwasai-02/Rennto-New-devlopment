import React from "react";
import { View, Text, TouchableOpacity, Modal } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import styles from "../OwnerAccountScreen.styles";

interface OwnerProfileEditModalProps {
  visible: boolean;
  onClose: () => void;
  onTakePhoto: () => void;
  onPickImage: () => void;
  onRemovePhoto?: () => void;
  hasProfileImage?: boolean;
  onEditProfileDetails: () => void;
  t: (key: string) => string;
}

export const OwnerProfileEditModal: React.FC<OwnerProfileEditModalProps> = ({
  visible,
  onClose,
  onTakePhoto,
  onPickImage,
  onRemovePhoto,
  hasProfileImage = false,
  onEditProfileDetails,
  t,
}) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t("profile_settings") || "Profile Settings"}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.modalOption}
            onPress={() => {
              onClose();
              setTimeout(() => {
                onTakePhoto();
              }, 350);
            }}
          >
            <View style={[styles.optionIcon, styles.optionIconBlue]}>
              <Ionicons name="camera-outline" size={24} color="#0369A1" />
            </View>
            <Text style={styles.optionLabel}>{t("take_photo") || "Take Photo"}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.modalOption}
            onPress={() => {
              onClose();
              setTimeout(() => {
                onPickImage();
              }, 350);
            }}
          >
            <View style={[styles.optionIcon, styles.optionIconPurple]}>
              <Ionicons name="image-outline" size={24} color="#7A3FC4" />
            </View>
            <Text style={styles.optionLabel}>{t("choose_gallery") || "Choose from Gallery"}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.modalOption}
            onPress={() => {
              onClose();
              setTimeout(() => {
                onEditProfileDetails();
              }, 300);
            }}
          >
            <View style={[styles.optionIcon, styles.optionIconGreen]}>
              <Ionicons name="create-outline" size={24} color="#059669" />
            </View>
            <Text style={styles.optionLabel}>{t("edit_profile_details") || "Edit"}</Text>
          </TouchableOpacity>

          {hasProfileImage && onRemovePhoto && (
            <TouchableOpacity
              style={styles.modalOption}
              onPress={() => {
                onClose();
                setTimeout(() => {
                  onRemovePhoto();
                }, 300);
              }}
            >
              <View style={[styles.optionIcon, { backgroundColor: "#FEE2E2" }]}>
                <Ionicons name="trash-outline" size={24} color="#DC2626" />
              </View>
              <Text style={[styles.optionLabel, { color: "#DC2626" }]}>
                {t("remove_photo") || "Remove Photo"}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity style={styles.modalCancelBtn} onPress={onClose}>
            <Text style={styles.modalCancelText}>{t("cancel") || "Cancel"}</Text>
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

export default OwnerProfileEditModal;
