import React from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useLanguage } from "../../../../../utils/LanguageContext";
import { OwnerAnnouncementItem, getCategoryColors } from "./announcementTypes";
import styles from "../OwnerAnnouncementScreen.styles";

interface AnnouncementCardProps {
  item: OwnerAnnouncementItem;
  onReuse: (item: OwnerAnnouncementItem) => void;
  onDelete: (id: string) => void;
}

export const AnnouncementCard: React.FC<AnnouncementCardProps> = ({
  item,
  onReuse,
  onDelete,
}) => {
  const { t } = useLanguage();
  const catColor = getCategoryColors(item.category);
  const localizeAudience = (aud: string) => {
    const low = String(aud || "").trim().toLowerCase();
    if (low === "all" || low.includes("all")) return t("all_tenants");
    return aud;
  };
  const localizeCat = (cat: string) => {
    const low = String(cat || "").trim().toLowerCase();
    if (low === "maintenance") return t("issue_cat_maintenance");
    if (low === "rules") return t("cat_rules");
    if (low === "event") return t("cat_event");
    if (low === "urgent") return t("cat_urgent");
    if (low === "notice" || low === "general") return t("cat_general");
    return cat;
  };
  return (
    <View style={styles.announcementCard}>
      <View style={styles.cardTopRow}>
        <View style={[styles.categoryBadge, { backgroundColor: catColor.bg }]}>
          <Text style={[styles.categoryText, { color: catColor.text }]}>
            {localizeCat(item.category)}
          </Text>
        </View>
        <Text style={styles.timestampText}>
          {new Date(item.createdAt).toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short",
            year: "numeric",
          })}
        </Text>
      </View>

      <Text style={styles.announcementTitle}>{item.title}</Text>
      <Text style={styles.announcementMessage}>{item.message}</Text>

      <View style={styles.cardFooterRow}>
        <View style={styles.targetPill}>
          <Ionicons name="people-outline" size={13} color="#475569" />
          <Text style={styles.targetPillText}>
            {localizeAudience(item.targetAudience)} •{" "}
            {t("tenants_count_label", { count: String(item.recipientCount) })}
          </Text>
        </View>

        <View style={styles.cardActionIcons}>
          <TouchableOpacity
            style={styles.iconActionBtn}
            onPress={() => onReuse(item)}
          >
            <Ionicons name="repeat-outline" size={14} color="#6C2BD9" />
            <Text style={styles.iconActionText}>{t("reuse_btn")}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.deleteIconBtn}
            onPress={() => onDelete(item.id)}
          >
            <Ionicons name="trash-outline" size={15} color="#DC2626" />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};
