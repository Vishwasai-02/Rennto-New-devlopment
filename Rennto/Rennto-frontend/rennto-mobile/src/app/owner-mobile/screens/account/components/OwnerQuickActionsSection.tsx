import React from "react";
import { View, Text, TouchableOpacity, Image, ScrollView } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { QuickActionBtn } from "./OwnerAccountSubcomponents";
import { useOwnerVisitCounts } from "../../../hooks/useOwnerVisitCounts";
import styles from "../OwnerAccountScreen.styles";

interface OwnerQuickActionsSectionProps {
  t: (key: string) => string;
  navigation: any;
  selectedAccount: any;
  editableOwner: any;
  loadAccounts: () => Promise<any>;
  setShowPropertyImagesModal: (visible: boolean) => void;
  setShowAddAccountModal: (visible: boolean) => void;
}

export const OwnerQuickActionsSection: React.FC<OwnerQuickActionsSectionProps> = ({
  t,
  navigation,
  selectedAccount,
  editableOwner,
  loadAccounts,
  setShowPropertyImagesModal,
  setShowAddAccountModal,
}) => {
  const { visitCounts } = useOwnerVisitCounts();
  const primaryImage = editableOwner?.propertyImage || selectedAccount?.property_image || null;
  const galleryImages: string[] = Array.isArray(editableOwner?.propertyImages)
    ? editableOwner.propertyImages.filter((u: any) => typeof u === "string" && u.trim().length > 0)
    : [];
  const visiblePropertyImages =
    galleryImages.length > 0 ? galleryImages : primaryImage ? [primaryImage] : [];
  const handleAddExtraProperty = async () => {
    await loadAccounts();
    setShowAddAccountModal(true);
  };

  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          {t("property_details") || "Property details"}
        </Text>
      </View>

      {/* Existing Property Actions (unchanged content) */}
      <View style={styles.quickActionsGrid}>
        <QuickActionBtn
          icon="business-outline"
          label={t("edit_building") || "Edit Building"}
          color="#7C3AED"
          bg="#F5F3FF"
          onPress={() => navigation.navigate("OwnerEditBuilding")}
        />
        <QuickActionBtn
          icon="images-outline"
          label={t("upload_images") || "Upload Images"}
          color="#0284C7"
          bg="#F0F9FF"
          onPress={() => setShowPropertyImagesModal(true)}
        />
        <QuickActionBtn
          icon="calendar-outline"
          label={t("schedule_visit") || "Schedule Visit"}
          color="#059669"
          bg="#ECFDF5"
          badgeCount={visitCounts.upcoming}
          onPress={() => navigation.navigate("OwnerVisits")}
        />
      </View>

      {/* Active Property Summary & Add Extra Property */}
      <View style={[styles.combinedAccountsCard, { marginTop: 14 }]}>
        <View style={styles.currentPropertyBadgeRow}>
          <View style={styles.currentPropertyDot} />
          <Text style={styles.currentPropertyBadgeText}>
            {t("current_property") || "CURRENT PROPERTY"}
          </Text>
        </View>

        <View style={styles.propertyRow}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setShowPropertyImagesModal(true)}
            style={styles.propertyImageContainer}
          >
            {primaryImage ? (
              <Image
                source={{
                  uri: primaryImage,
                }}
                style={styles.propertyImageFull}
              />
            ) : (
              <Ionicons name="business" size={28} color="#7C3AED" />
            )}
          </TouchableOpacity>

          <View style={styles.propertyDetails}>
            <Text style={styles.propertyNameText} numberOfLines={1}>
              {editableOwner?.propertyName ||
                selectedAccount?.property_name ||
                selectedAccount?.name ||
                "Property Name"}
            </Text>

            <View style={styles.propertyLocationRow}>
              <Ionicons
                name="location-sharp"
                size={14}
                color="#6B7280"
                style={styles.iconMarginRight}
              />
              <Text style={styles.propertyLocationText} numberOfLines={1}>
                {editableOwner?.location ||
                  selectedAccount?.location ||
                  selectedAccount?.area ||
                  "Location not set"}
              </Text>
            </View>

            <View style={styles.propertyOwnerRoleRow}>
              <Ionicons
                name="person-outline"
                size={13}
                color="#7C3AED"
                style={styles.iconMarginRight}
              />
              <Text style={styles.propertyOwnerRoleText} numberOfLines={1}>
                {editableOwner?.role ||
                  (selectedAccount?.property_type
                    ? `${selectedAccount.property_type.charAt(0).toUpperCase() + selectedAccount.property_type.slice(1)} Owner`
                    : "Property Owner")}
              </Text>
            </View>
          </View>
        </View>

        {visiblePropertyImages.length > 0 && (
          <View style={styles.propertyPhotosSection}>
            <View style={styles.propertyPhotosHeader}>
              <Text style={styles.propertyPhotosTitle}>
                {t("property_images") || "Property Photos"} ({visiblePropertyImages.length})
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setShowPropertyImagesModal(true)}
              >
                <Text style={styles.propertyPhotosManageText}>
                  {t("manage") || "Manage"}
                </Text>
              </TouchableOpacity>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.propertyPhotosStrip}
            >
              {visiblePropertyImages.map((uri, idx) => (
                <TouchableOpacity
                  key={`${idx}-${uri.slice(0, 32)}`}
                  activeOpacity={0.85}
                  onPress={() => setShowPropertyImagesModal(true)}
                  style={styles.propertyPhotoThumbWrapper}
                >
                  <Image source={{ uri }} style={styles.propertyPhotoThumb} />
                  {idx === 0 && (
                    <View style={styles.propertyCoverBadge}>
                      <Text style={styles.propertyCoverBadgeText}>Cover</Text>
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        )}

        <View style={styles.cardDivider} />

        <TouchableOpacity
          activeOpacity={0.75}
          style={styles.addPropertyRow}
          onPress={handleAddExtraProperty}
        >
          <View style={styles.addPropertyIconBox}>
            <Ionicons name="add-circle-outline" size={26} color="#7C3AED" />
          </View>

          <View style={styles.propertyDetails}>
            <Text style={styles.addPropertyTitle}>
              {t("add_extra_property") || "Add Extra Property"}
            </Text>
            <Text style={styles.addPropertySubtitle}>
              {t("add_extra_property_sub") || "Register or add a new property"}
            </Text>
          </View>

          <Ionicons name="chevron-forward" size={22} color="#7C3AED" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

export default OwnerQuickActionsSection;
