import React from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  ScrollView,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import PropertyImagesUpload from "../../../../../../components/PropertyImagesUpload";
import styles from "../../OwnerAccountScreen.styles";

export interface OwnerPropertyImagesModalProps {
  visible: boolean;
  onClose: () => void;
  ownerPhone: string;
  propertyCode?: string;
  onImagesUpdated?: () => void;
  t: (key: string) => string;
}

export const OwnerPropertyImagesModal: React.FC<OwnerPropertyImagesModalProps> = ({
  visible,
  onClose,
  ownerPhone,
  propertyCode,
  onImagesUpdated,
  t,
}) => {
  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
        />
        <View style={[styles.modalContent, styles.propertyImagesModalContent]}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{t("property_images") || "Property Images"}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#64748B" />
            </TouchableOpacity>
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.paddingBottom20}>
            <PropertyImagesUpload
              ownerPhone={ownerPhone}
              propertyCode={propertyCode}
              onImagesUpdated={() => onImagesUpdated?.()}
            />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

export default OwnerPropertyImagesModal;
