import React from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  RefreshControl,
  Platform,
  StatusBar,
  KeyboardAvoidingView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { FocusAwareStatusBar } from "../../../../components/common/FocusAwareStatusBar";
import { EmptyState } from "../../../../components/common/EmptyState";
import styles from "./OwnerAnnouncementScreen.styles";
import { CATEGORIES, QUICK_TEMPLATES } from "./announcements/announcementTypes";
import { AnnouncementCard } from "./announcements/AnnouncementCard";
import { useOwnerAnnouncements } from "./useOwnerAnnouncements";

export default function OwnerAnnouncementScreen({ navigation }: any) {
  const insets = useSafeAreaInsets();
  const statusBarHeight =
    insets.top || (Platform.OS === "android" ? StatusBar.currentHeight || 24 : 44);

  const {
    t,
    property,
    title,
    setTitle,
    message,
    setMessage,
    category,
    setCategory,
    selectedTarget,
    setSelectedTarget,
    announcements,
    historyFilter,
    setHistoryFilter,
    sending,
    refreshing,
    targetOptions,
    currentTargetObj,
    filteredHistory,
    onRefresh,
    handleApplyTemplate,
    handleSendAnnouncement,
    handleReuseAnnouncement,
    handleDeleteAnnouncement,
  } = useOwnerAnnouncements();

  return (
    <View style={[styles.container, { paddingLeft: insets.left, paddingRight: insets.right }]}>
      <FocusAwareStatusBar barStyle="dark-content" />

      {/* Header */}
      <View style={[styles.header, { paddingTop: statusBarHeight + 10 }]}>
        <View style={styles.headerLeft}>
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            style={styles.backBtn}
            activeOpacity={0.75}
          >
            <Ionicons name="arrow-back" size={22} color="#6C2BD9" />
          </TouchableOpacity>
          <View style={styles.headerTitleGroup}>
            <Text style={styles.headerTitle}>{t("announcements") || "Announcements"}</Text>
            <Text style={styles.headerSubtitle} numberOfLines={1}>
              {`${property?.name || t("my_property")} • ${t("send_updates_to_tenants")}`}
            </Text>
          </View>
        </View>
      </View>

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: Math.max(insets.bottom + 24, 32) }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#6C2BD9"]}
            tintColor="#6C2BD9"
          />
        }
      >
        {/* Compose Card */}
        <View style={styles.composerCard}>
          <View style={styles.composerHeaderRow}>
            <View style={styles.composerIconWrap}>
              <Ionicons name="megaphone" size={18} color="#6C2BD9" />
            </View>
            <Text style={styles.composerTitle}>{t("new_tenant_announcement")}</Text>
          </View>

          <Text style={styles.fieldLabel}>{t("quick_update_templates")}</Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.templatesRow}
          >
            {QUICK_TEMPLATES.map((tpl) => (
              <TouchableOpacity
                key={tpl.label}
                style={styles.templateChip}
                onPress={() => handleApplyTemplate(tpl)}
                activeOpacity={0.75}
              >
                <Text style={styles.templateChipText}>{tpl.label}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          <Text style={styles.fieldLabel}>{t("update_category")}</Text>
          <View style={styles.chipsRow}>
            {CATEGORIES.map((cat) => {
              const selected = category === cat;
              return (
                <TouchableOpacity
                  key={cat}
                  style={[styles.chip, selected && styles.chipActive]}
                  onPress={() => setCategory(cat)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextActive]}>{cat}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>{t("send_to")}</Text>
          <View style={styles.chipsRow}>
            {targetOptions.map((opt) => {
              const selected = selectedTarget === opt.key;
              return (
                <TouchableOpacity
                  key={opt.key}
                  style={[styles.chip, selected && styles.chipActive]}
                  onPress={() => setSelectedTarget(opt.key)}
                  activeOpacity={0.75}
                >
                  <Text style={[styles.chipText, selected && styles.chipTextActive]}>
                    {opt.label} ({opt.count})
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={styles.fieldLabel}>{t("announcement_title")}</Text>
          <TextInput
            style={styles.input}
            placeholder={t("announcement_title_placeholder")}
            placeholderTextColor="#9CA3AF"
            value={title}
            onChangeText={setTitle}
          />

          <Text style={styles.fieldLabel}>{t("message_update_details")}</Text>
          <TextInput
            style={[styles.input, styles.messageInput]}
            placeholder={t("announcement_message_placeholder")}
            placeholderTextColor="#9CA3AF"
            value={message}
            onChangeText={setMessage}
            multiline
          />

          <View style={styles.recipientSummaryBar}>
            <Ionicons name="people" size={16} color="#1D4ED8" />
            <Text style={styles.recipientSummaryText}>
              {`${t("target_audience")}: ${currentTargetObj.label} (${currentTargetObj.count} ${
                currentTargetObj.count === 1 ? t("active_tenant") : t("active_tenants")
              })`}
            </Text>
          </View>

          <TouchableOpacity
            style={[styles.sendBtn, sending && { opacity: 0.7 }]}
            onPress={handleSendAnnouncement}
            disabled={sending}
            activeOpacity={0.8}
          >
            {sending ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="send" size={17} color="#FFFFFF" />
            )}
            <Text style={styles.sendBtnText}>
              {sending ? t("sending") : t("send_announcement")}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sent Announcements History */}
        <View style={styles.historyHeaderRow}>
          <Text style={styles.historySectionTitle}>{t("sent_announcements")}</Text>
          <View style={styles.historyCountBadge}>
            <Text style={styles.historyCountText}>
              {t("sent_count", { count: announcements.length })}
            </Text>
          </View>
        </View>

        {announcements.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.historyFilterScroll}
            contentContainerStyle={styles.templatesRow}
          >
            {["All", ...CATEGORIES].map((filterCat) => {
              const isSelected = historyFilter === filterCat;
              return (
                <TouchableOpacity
                  key={filterCat}
                  style={[styles.chip, isSelected && styles.chipActive]}
                  onPress={() => setHistoryFilter(filterCat)}
                >
                  <Text style={[styles.chipText, isSelected && styles.chipTextActive]}>
                    {filterCat === "All" ? t("all") : filterCat}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {filteredHistory.length === 0 ? (
          <EmptyState
            imageSource={require('../../../../../assets/images/empty_announcements.png')}
            title={t("no_announcements_yet")}
            subtitle={t("no_announcements_sub")}
            compact
          />
        ) : (
          filteredHistory.map((item) => (
            <AnnouncementCard
              key={item.id}
              item={item}
              onReuse={handleReuseAnnouncement}
              onDelete={handleDeleteAnnouncement}
            />
          ))
        )}
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}
